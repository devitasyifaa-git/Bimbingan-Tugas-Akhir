
pipeline {
    agent any

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timestamps()
    }

    environment {
        COMPOSE_PROJECT_NAME = 'bimbingan-tugas-akhir'
        APP_URL = 'http://localhost:8080'
    }

    triggers {
        githubPush()
    }

    stages {

        stage('Checkout SCM') {
            steps {
                echo 'Mengambil source code terbaru dari GitHub'
                checkout scm
            }
        }

        stage('Syntax & Integrity Test') {
            steps {
                echo 'Memeriksa sintaks dan kelengkapan aplikasi'

                bat '''
                    if not exist backend\\app.py exit /b 1
                    if not exist backend\\Dockerfile exit /b 1
                    if not exist frontend\\index.html exit /b 1
                    if not exist nginx.conf exit /b 1

                    python -m compileall -q backend
                    if errorlevel 1 exit /b 1

                    docker compose config --quiet
                    if errorlevel 1 exit /b 1

                    docker info > nul
                    if errorlevel 1 exit /b 1
                '''
            }
        }

        stage('Build & Scale Deploy') {
            steps {
                echo 'Membangun dan menjalankan dua replika backend'

                bat '''
                    docker compose up -d --build --scale backend=2
                    if errorlevel 1 exit /b 1

                    docker compose ps
                '''
            }
        }

        stage('Health Check Verification') {
            steps {
                echo 'Memeriksa kesehatan layanan aplikasi'

                bat '''
                    curl.exe -f --retry 10 --retry-delay 3 --retry-all-errors --connect-timeout 5 --max-time 10 %APP_URL%/health
                '''
            }
        }
    }

    post {
        success {
            echo 'Pipeline berhasil. Aplikasi siap digunakan.'
        }

        failure {
            echo 'Pipeline gagal. Silakan periksa Console Output.'
        }

        always {
            echo 'Proses CI/CD selesai.'
        }
    }
}
