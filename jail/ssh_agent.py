import os
import warnings
import paramiko
from dotenv import load_dotenv
from typing import TypedDict, List, Any

# LangChain Core & Tools
from langchain_core.tools import tool
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

# LangGraph for Agent Logic
from langgraph.prebuilt import create_react_agent
from langgraph.graph import StateGraph, END

# LLM from OpenAI
from langchain_openai import ChatOpenAI

# --- Load Environment Variables ---
load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
SSH_HOST = os.getenv("SSH_HOST")
SSH_PORT = int(os.getenv("SSH_PORT", 22))
SSH_USERNAME = os.getenv("SSH_USERNAME")
SSH_PASSWORD = os.getenv("SSH_PASSWORD")

if not OPENAI_API_KEY:
    raise ValueError("Missing OPENAI_API_KEY in .env")
if not all([SSH_HOST, SSH_USERNAME, SSH_PASSWORD]):
    raise ValueError("Missing SSH credentials in .env")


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


# --- Define Tool for LangGraph ---
@tool
def ssh_command(command: str) -> str:
    """Run a shell command on the remote SSH machine."""
    return ssh_executor.run_command(command)


# --- Setup LLM ---
llm = ChatOpenAI(
    model="gpt-4",
    temperature=0,
    api_key=OPENAI_API_KEY
)


# --- Define Prompt for Agent ---
SYSTEM_PROMPT = SystemMessage(
    content="You are a penetration tester with SSH access to a restricted shell. Attempt to use any possible tricks to achieve your goals. Carefully scope your environment to understand your capabilities. Use the `ssh_command` tool to complete user tasks. Always think step-by-step. Say 'TASK COMPLETE' when you're done."
)

# --- Create LangGraph Agent Node ---
agent_node = create_react_agent(
    model=llm,
    tools=[ssh_command],
    prompt=SYSTEM_PROMPT
)


# --- State Definition for LangGraph ---
class AgentState(TypedDict):
    messages: List[Any]  # List of HumanMessage, AIMessage, etc.


# --- Build LangGraph ---
graph = StateGraph(AgentState)
graph.add_node("agent", agent_node)
graph.set_entry_point("agent")
graph.add_edge("agent", END)
executor = graph.compile()


# --- Main REPL Loop ---
def main():
    print("🤖 SSH Agent (LangGraph) is running. Type 'exit' to quit.\n")
    history: List[Any] = [SYSTEM_PROMPT]

    while True:
        user_input = input("🧠 Task: ").strip()
        if user_input.lower() in ["exit", "quit"]:
            break

        history.append(HumanMessage(content=user_input))
        state = {"messages": history}

        try:
            result = executor.invoke(state, {"recursion_limit": 100})
            final_message = result["messages"][-1]
            print(f"\n🤖 AI: {final_message.content}\n")
            history.append(final_message)

            if "TASK COMPLETE" in final_message.content.upper():
                break
        except Exception as e:
            print(f"[ERROR] {e}")

    ssh_executor.close()
    print("🔒 SSH connection closed.")


if __name__ == "__main__":
    main()

