import json
import time
from core.gemini_client import generate_text, genai
from core.logger import logger

class ReportGeneratorAgent:
    def __init__(self, client: genai.Client):
        self.client = client
        with open("prompts.json", "r", encoding="utf-8") as f:
            prompts = json.load(f)
        self.system_instruction = prompts.get("report_generator_agent", "")
        
    def run(self, verified_findings: str) -> str:
        logger.info("ReportGeneratorAgent started.")
        logger.debug(f"ReportGeneratorAgent input (verified findings length): {len(verified_findings)}")
        start_time = time.time()
        prompt = f"Please generate a professional Markdown report based on these verified findings:\n\n{verified_findings}"
        result = generate_text(self.client, prompt, self.system_instruction)
        end_time = time.time()
        logger.info(f"ReportGeneratorAgent completed in {end_time - start_time:.2f} seconds.")
        logger.debug(f"ReportGeneratorAgent output: {result}")
        return result
