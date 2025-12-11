# Contest Management System - Backend

IOI зарчимтай Contest Management System-ийн backend API. C++, Java, C, Python хэлүүдийг дэмжинэ.

## Технологи

- **Backend**: Node.js + TypeScript + Express
- **Database**: PostgreSQL + Prisma ORM
- **Queue**: Bull + Redis
- **Judge**: Docker containers
- **Real-time**: Socket.IO
- **Authentication**: JWT

## Онцлог шинж чанарууд

✅ Multi-language support (C++, Java, C, Python)
✅ IOI/ICPC scoring systems
✅ Subtask-based scoring
✅ Real-time judge updates
✅ Contest leaderboard
✅ Secure code execution (Docker)
✅ Time & Memory limits
✅ WebSocket notifications

## Суулгах заавар

### 1. Dependencies суулгах

```bash
npm install
```

### 2. Environment variables тохируулах

```bash
cp .env.example .env
```

`.env` файлд өөрийн тохиргоог оруул:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/contest_db?schema=public"
JWT_SECRET=your-secret-key
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 3. Database migration ажиллуулах

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Docker judge runner image бүтээх

```bash
cd docker/judge-environments
docker build -t judge-runner .
```

### 5. Redis эхлүүлэх

```bash
# Docker-ээр
docker run -d -p 6379:6379 redis:alpine

# эсвэл docker-compose ашиглах
docker-compose up redis
```

### 6. Development server ажиллуулах

```bash
npm run dev
```

Server http://localhost:5000 дээр ажиллана.

## Docker Compose ашиглах

Бүх зүйлийг нэг дор ажиллуулах:

```bash
docker-compose up -d
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Шинэ хэрэглэгч бүртгэх
- `POST /api/auth/login` - Нэвтрэх
- `GET /api/auth/profile` - Хэрэглэгчийн мэдээлэл

### Contests
- `POST /api/contests` - Contest үүсгэх (Admin)
- `GET /api/contests` - Contest-уудыг харах
- `GET /api/contests/:id` - Contest-ийн дэлгэрэнгүй
- `POST /api/contests/:id/register` - Contest-д бүртгүүлэх
- `GET /api/contests/:id/leaderboard` - Scoreboard

### Problems
- `POST /api/problems` - Бодлого үүсгэх (Admin)
- `GET /api/problems` - Бодлогуудыг харах
- `GET /api/problems/:id` - Бодлогын дэлгэрэнгүй
- `POST /api/problems/add-to-contest` - Contest-д нэмэх (Admin)
- `POST /api/problems/test-cases` - Test case нэмэх (Admin)

### Submissions
- `POST /api/submissions` - Код илгээх
- `GET /api/submissions` - Submission-ууд харах
- `GET /api/submissions/:id` - Submission дэлгэрэнгүй
- `GET /api/submissions/:id/code` - Submission-ий код харах

## WebSocket Events

Client-д холбогдох:
```javascript
const socket = io('http://localhost:5000');

// Contest-д join хийх
socket.emit('join-contest', contestId);

// Submission шинэчлэл сонсох
socket.on('submission-update', (data) => {
  console.log('Status:', data.status);
});

socket.on('test-case-update', (data) => {
  console.log('Test case:', data.testCaseId, data.status);
});

socket.on('submission-complete', (data) => {
  console.log('Score:', data.score, '/', data.totalPoints);
});
```

## Judge System

Judge system нь Docker container-уудад код ажиллуулж, дараах процессыг дамжуулна:

1. **Compilation** - Код compile хийгдэнэ
2. **Execution** - Test case бүрийн оролтыг ашиглаж ажиллуулна
3. **Validation** - Гаралтыг хүлээгдэж буй үр дүнтэй харьцуулна
4. **Scoring** - IOI эсвэл ICPC зарчмаар оноо тооцоолно

### Хязгаарлалт

- **Time Limit**: Test case бүрт тохируулсан хугацаа
- **Memory Limit**: Санах ойн дээд хязгаар (MB)
- **Network**: Disabled (--network=none)
- **File System**: Read-only

## Database Schema

Prisma schema-г `prisma/schema.prisma` файлд харна уу.

Үндсэн models:
- User
- Contest
- Problem
- Submission
- TestCase
- TestCaseResult
- ContestUser (leaderboard)

## Scripts

```bash
npm run dev          # Development mode
npm run build        # TypeScript compile
npm run start        # Production server
npm run prisma:migrate   # Database migration
npm run prisma:studio    # Prisma Studio GUI
```

## Production Deployment

1. Environment variables тохируулах
2. Database migration ажиллуулах
3. Docker images бүтээх
4. Redis cluster тохируулах
5. Load balancer (Nginx) тохируулах

## Хөгжүүлэлтийн дараагийн алхмууд

- [ ] Email notifications
- [ ] Contest analysis dashboard
- [ ] Advanced test case management
- [ ] Plagiarism detection
- [ ] Multi-server judge distribution
- [ ] Code submission history
- [ ] Problem difficulty rating
- [ ] User statistics & analytics

## Тусламж

Асуулт эсвэл санал байвал:
- Issue үүсгэх
- Pull request илгээх

## License

MIT
