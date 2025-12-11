import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Language } from '@prisma/client';

const execAsync = promisify(exec);

interface CompileResult {
  success: boolean;
  error?: string;
  executablePath?: string;
}

interface ExecuteResult {
  success: boolean;
  output?: string;
  error?: string;
  timeUsed: number;
  memoryUsed: number;
  status: 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT' | 'MEMORY_LIMIT' | 'RUNTIME_ERROR';
}

const LANGUAGE_CONFIG = {
  CPP: {
    extension: 'cpp',
    compile: (sourceFile: string, outputFile: string) =>
      `g++ -std=c++17 -O2 -Wall ${sourceFile} -o ${outputFile}`,
    execute: (executablePath: string) => executablePath,
  },
  C: {
    extension: 'c',
    compile: (sourceFile: string, outputFile: string) =>
      `gcc -std=c11 -O2 -Wall ${sourceFile} -o ${outputFile}`,
    execute: (executablePath: string) => executablePath,
  },
  JAVA: {
    extension: 'java',
    compile: (sourceFile: string) => `javac ${sourceFile}`,
    execute: (className: string) => `java ${className}`,
  },
  PYTHON: {
    extension: 'py',
    compile: null,
    execute: (sourceFile: string) => `python3 ${sourceFile}`,
  },
};

export class CompilerService {
  private workDir: string;

  constructor() {
    this.workDir = path.join(process.cwd(), 'uploads', 'submissions');
  }

  async compile(code: string, language: Language): Promise<CompileResult> {
    const config = LANGUAGE_CONFIG[language];
    const sessionId = uuidv4();
    const sourceFile = path.join(this.workDir, `${sessionId}.${config.extension}`);

    try {
      await fs.writeFile(sourceFile, code);

      if (!config.compile) {
        // No compilation needed (Python)
        return { success: true, executablePath: sourceFile };
      }

      const outputFile = path.join(this.workDir, sessionId);
      const compileCommand = config.compile(sourceFile, outputFile);

      const { stderr } = await execAsync(compileCommand, {
        timeout: 10000, // 10 seconds compile timeout
      });

      if (stderr) {
        return { success: false, error: stderr };
      }

      return { success: true, executablePath: outputFile };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async execute(
    executablePath: string,
    language: Language,
    input: string,
    timeLimit: number,
    memoryLimit: number
  ): Promise<ExecuteResult> {
    const config = LANGUAGE_CONFIG[language];
    const inputFile = path.join(this.workDir, `${uuidv4()}.in`);
    const outputFile = path.join(this.workDir, `${uuidv4()}.out`);

    try {
      await fs.writeFile(inputFile, input);

      let executeCommand: string;
      if (language === 'JAVA') {
        const className = path.basename(executablePath, '.class');
        executeCommand = config.execute(className);
      } else {
        executeCommand = config.execute(executablePath);
      }

      const startTime = Date.now();
      const dockerCommand = `
        docker run --rm \
          --memory=${memoryLimit}m \
          --cpus=1 \
          --network=none \
          --read-only \
          -v ${inputFile}:/input.txt:ro \
          -v ${outputFile}:/output.txt \
          judge-runner \
          timeout ${timeLimit / 1000} ${executeCommand} < /input.txt > /output.txt 2>&1
      `.trim().replace(/\s+/g, ' ');

      await execAsync(dockerCommand, {
        timeout: timeLimit + 1000,
      });

      const timeUsed = Date.now() - startTime;
      const output = await fs.readFile(outputFile, 'utf-8');

      // Clean up
      await fs.unlink(inputFile);
      await fs.unlink(outputFile);

      // Get memory usage (simplified)
      const memoryUsed = 0; // We'll implement proper memory tracking later

      return {
        success: true,
        output: output.trim(),
        timeUsed,
        memoryUsed,
        status: 'ACCEPTED',
      };
    } catch (error: any) {
      // Clean up
      try {
        await fs.unlink(inputFile);
        await fs.unlink(outputFile);
      } catch {}

      if (error.killed || error.signal === 'SIGTERM') {
        return {
          success: false,
          error: 'Time Limit Exceeded',
          timeUsed: timeLimit,
          memoryUsed: 0,
          status: 'TIME_LIMIT',
        };
      }

      return {
        success: false,
        error: error.message,
        timeUsed: 0,
        memoryUsed: 0,
        status: 'RUNTIME_ERROR',
      };
    }
  }

  async cleanup(executablePath: string) {
    try {
      await fs.unlink(executablePath);
    } catch (error) {
      // Ignore cleanup errors
    }
  }
}
