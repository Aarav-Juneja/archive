import paramiko
import os
from dotenv import load_dotenv
load_dotenv()


OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
SSH_HOST = os.getenv("SSH_HOST")
SSH_PORT = int(os.getenv("SSH_PORT", 22))
SSH_USERNAME = os.getenv("SSH_USERNAME")
SSH_PASSWORD = os.getenv("SSH_PASSWORD")

# --- SSH Executor ---
class SSHExecutor:
    def __init__(self, hostname, port, username, password):
        self.hostname = hostname
        self.port = port
        self.username = username
        self.password = password
        self.client = None

    def connect(self):
        if self.client is None:
            self.client = paramiko.SSHClient()
            self.client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
            self.client.connect(
                hostname=self.hostname,
                port=self.port,
                username=self.username,
                password=self.password
            )

    def run_command(self, command: str) -> str:
        try:
            self.connect()
            print(command)
            stdin, stdout, stderr = self.client.exec_command(command)
            out = stdout.read().decode().strip()
            err = stderr.read().decode().strip()
            print(out)
            print(err)
            return out if out else err
        except Exception as e:
            return f"[SSH ERROR] {str(e)}"

    def close(self):
        if self.client:
            self.client.close()


# Instantiate the SSH runner
ssh_executor = SSHExecutor(
    hostname=SSH_HOST,
    port=SSH_PORT,
    username=SSH_USERNAME,
    password=SSH_PASSWORD
)
ssh_executor.run_command("cat /flag.txt")
