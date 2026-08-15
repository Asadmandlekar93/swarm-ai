import os
import sys

from core.logger import logger
from core.gemini_client import get_client
from agents.research_agent import ResearchAgent
from agents.summarizer_agent import SummarizerAgent
from agents.fact_checker_agent import FactCheckerAgent
from agents.report_generator_agent import ReportGeneratorAgent

def main():
    print("========================================")
    print("      SWARM AI RESEARCH ASSISTANT       ")
    print("========================================")
    print()
    
    try:
        question = input("Enter your research question:\n> ").strip()
    except EOFError:
        print("\nError: Input terminated unexpectedly.")
        sys.exit(1)
        
    if not question:
        print("Error: Question cannot be empty.")
        sys.exit(1)
        
    logger.info("Initializing AI Swarm...")
    
    # Initialize the client early so it fails fast if API key is missing
    client = get_client()
    
    try:
        research_agent = ResearchAgent(client)
        summarizer_agent = SummarizerAgent(client)
        fact_checker_agent = FactCheckerAgent(client)
        report_generator_agent = ReportGeneratorAgent(client)
    except FileNotFoundError:
        logger.error("prompts.json not found.")
        print("Error: prompts.json configuration file is missing.")
        sys.exit(1)
    except Exception as e:
        logger.error(f"Failed to initialize agents: {e}")
        print(f"Error: Failed to initialize agents: {e}")
        sys.exit(1)
    
    logger.info("Started working on: %s", question)
    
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
    
    try:
        with open(report_path, "w", encoding="utf-8") as f:
            f.write(final_report)
        
        logger.info(f"Research completed successfully. Report saved to: {report_path}")
        print("\nResearch completed successfully.")
        
        print("--- REPORT PREVIEW ---\n")
        # Print a short preview
        preview_length = 600
        if len(final_report) > preview_length:
            print(final_report[:preview_length].strip() + "\n\n...\n[Report truncated for preview]")
        else:
            print(final_report)
            
    except IOError as e:
        logger.error(f"Error saving report: {e}")

if __name__ == "__main__":
    main()
