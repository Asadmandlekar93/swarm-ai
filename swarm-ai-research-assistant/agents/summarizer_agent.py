import json
import time
from core.gemini_client import generate_text, genai
from core.logger import logger

class SummarizerAgent:
    def __init__(self, client: genai.Client):
        self.client = client
        with open("prompts.json", "r", encoding="utf-8") as f:
            prompts = json.load(f)
        self.system_instruction = prompts.get("summarizer_agent", "")
        
    def run(self, research_notes: str) -> str:
        logger.info("SummarizerAgent started.")
        logger.debug(f"SummarizerAgent input (research notes length): {len(research_notes)}")
        start_time = time.time()
        prompt = f"Please summarize and structure the following research notes:\n\n{research_notes}"
        result = generate_text(self.client, prompt, self.system_instruction)
        end_time = time.time()
        logger.info(f"SummarizerAgent completed in {end_time - start_time:.2f} seconds.")
        logger.debug(f"SummarizerAgent output: {result}")
        return result
