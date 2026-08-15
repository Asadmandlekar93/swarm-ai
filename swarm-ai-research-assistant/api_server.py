import json
import os
import sys
import logging
from http.server import HTTPServer, BaseHTTPRequestHandler

# Add the current directory to path to ensure core and agents are importable
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from core.logger import logger
from core.gemini_client import get_client, get_supported_model
from agents.research_agent import ResearchAgent
from agents.summarizer_agent import SummarizerAgent
from agents.fact_checker_agent import FactCheckerAgent
from agents.report_generator_agent import ReportGeneratorAgent

# Custom log handler to capture logs in memory for the response
class MemoryLogHandler(logging.Handler):
    def __init__(self):
        super().__init__()
        self.records = []

    def emit(self, record):
        self.records.append(self.format(record))

    def clear(self):
        self.records.clear()

# Initialize the memory log handler and add it to the logger
memory_handler = MemoryLogHandler()
memory_handler.setFormatter(logging.Formatter('%(message)s'))
memory_handler.setLevel(logging.INFO)
logger.addHandler(memory_handler)

class ResearchAPIHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        """Handle CORS preflight requests."""
        self.send_response(200)
        self.send_cors_headers()
        self.end_headers()

    def send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS, GET")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_GET(self):
        """Liveness probe / status check."""
        self.send_response(200)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        
        # Check API key presence
        api_key = os.environ.get("GEMINI_API_KEY")
        status = "configured" if (api_key and api_key != "your_api_key_here") else "missing"
        
        response = {
            "status": "online",
            "api_key_status": status
        }
        self.wfile.write(json.dumps(response).encode("utf-8"))

    def do_POST(self):
        """Execute the swarm research pipeline."""
        if self.path != "/api/research":
            self.send_response(404)
            self.end_headers()
            return

        memory_handler.clear()
        
        # Read content length
        content_length = int(self.headers.get("Content-Length", 0))
        post_data = self.rfile.read(content_length)
        
        try:
            body = json.loads(post_data.decode("utf-8"))
        except Exception:
            self.send_error_response(400, "Invalid JSON body.")
            return

        question = body.get("question", "").strip()
        if not question:
            self.send_error_response(400, "Question cannot be empty.")
            return

        logger.info(f"Received API request for question: {question}")
        
        try:
            # 1. Initialize client
            client = get_client()
            model_used = get_supported_model(client)
            
            # 2. Initialize agents
            research_agent = ResearchAgent(client)
            summarizer_agent = SummarizerAgent(client)
            fact_checker_agent = FactCheckerAgent(client)
            report_generator_agent = ReportGeneratorAgent(client)
            
            # 3. Run pipeline with verification logs
            logger.info("[PIPELINE] [1/4] ResearchAgent: Executing. Input: original question.")
            research_result = research_agent.run(question)
            logger.info(f"[PIPELINE] ResearchAgent completed. Output length: {len(research_result)} characters.")
            
            logger.info("[PIPELINE] [2/4] SummarizerAgent: Executing. Input: ResearchAgent output (Verified input source: ResearchAgent).")
            summary = summarizer_agent.run(research_result)
            logger.info(f"[PIPELINE] SummarizerAgent completed. Output length: {len(summary)} characters.")
            
            logger.info("[PIPELINE] [3/4] FactCheckerAgent: Executing. Input: SummarizerAgent output (Verified input source: SummarizerAgent).")
            verified = fact_checker_agent.run(summary)
            logger.info(f"[PIPELINE] FactCheckerAgent completed. Output length: {len(verified)} characters.")
            
            logger.info("[PIPELINE] [4/4] ReportGeneratorAgent: Executing. Input: FactCheckerAgent output (Verified input source: FactCheckerAgent).")
            final_report = report_generator_agent.run(verified)
            logger.info(f"[PIPELINE] ReportGeneratorAgent completed. Output length: {len(final_report)} characters.")
            
            # Save the final report
            os.makedirs("output", exist_ok=True)
            report_path = os.path.join("output", "report.md")
            with open(report_path, "w", encoding="utf-8") as f:
                f.write(final_report)
            
            # Build and send success response
            response_payload = {
                "success": True,
                "model_used": model_used,
                "logs": list(memory_handler.records),
                "steps": {
                    "research": research_result,
                    "summary": summary,
                    "fact_check": verified,
                    "report": final_report
                }
            }
            
            self.send_response(200)
            self.send_cors_headers()
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(response_payload).encode("utf-8"))
            
        except ValueError as ve:
            logger.error(f"Validation error: {ve}")
            self.send_error_response(400, str(ve), list(memory_handler.records))
        except Exception as e:
            logger.error(f"Pipeline error: {e}")
            self.send_error_response(500, f"An error occurred during execution: {str(e)}", list(memory_handler.records))

    def send_error_response(self, status_code, message, logs=None):
        self.send_response(status_code)
        self.send_cors_headers()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        
        error_payload = {
            "success": False,
            "error": message,
            "logs": logs or list(memory_handler.records)
        }
        self.wfile.write(json.dumps(error_payload).encode("utf-8"))

def run_server(port=8000):
    server_address = ('', port)
    httpd = HTTPServer(server_address, ResearchAPIHandler)
    print(f"Starting Swarm AI Research Backend server on port {port}...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping backend server.")
        httpd.server_close()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    run_server(port)
