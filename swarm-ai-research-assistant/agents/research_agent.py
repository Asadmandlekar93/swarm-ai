import json
import time
from core.gemini_client import generate_text, genai
from core.logger import logger

class ResearchAgent:
    def __init__(self, client: genai.Client):
        self.client = client
        with open("prompts.json", "r", encoding="utf-8") as f:
            prompts = json.load(f)
        self.system_instruction = prompts.get("research_agent", "")
        
    def run(self, question: str) -> str:
        logger.info(f"ResearchAgent started with input: {question}")
        start_time = time.time()
        prompt = f"Please research the following topic and provide detailed notes:\n\nTopic: {question}"
        result = generate_text(self.client, prompt, self.system_instruction)
        end_time = time.time()
        logger.info(f"ResearchAgent completed in {end_time - start_time:.2f} seconds.")
        logger.debug(f"ResearchAgent output: {result}")
        return result
