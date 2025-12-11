FROM ubuntu:22.04

# Set non-interactive mode
ENV DEBIAN_FRONTEND=noninteractive

# Install compilers and runtime environments
RUN apt-get update && apt-get install -y \
    g++ \
    gcc \
    python3 \
    python3-pip \
    openjdk-17-jdk \
    coreutils \
    && rm -rf /var/lib/apt/lists/*

# Create a non-root user for running submissions
RUN useradd -m -u 1001 runner

# Set working directory
WORKDIR /workspace

# Switch to non-root user
USER runner

# Set default command
CMD ["/bin/bash"]
