import json
import time
from core.gemini_client import generate_text, genai
from core.logger import logger

class FactCheckerAgent:
    def __init__(self, client: genai.Client):
        self.client = client
        with open("prompts.json", "r", encoding="utf-8") as f:
            prompts = json.load(f)
        self.system_instruction = prompts.get("fact_checker_agent", "")
        
    def run(self, summary: str) -> str:
        logger.info("FactCheckerAgent started.")
        logger.debug(f"FactCheckerAgent input (summary length): {len(summary)}")
        start_time = time.time()
        prompt = f"Please fact-check, verify, and correct the following summary:\n\n{summary}"
        result = generate_text(self.client, prompt, self.system_instruction)
        end_time = time.time()
        logger.info(f"FactCheckerAgent completed in {end_time - start_time:.2f} seconds.")
        logger.debug(f"FactCheckerAgent output: {result}")
        return result
