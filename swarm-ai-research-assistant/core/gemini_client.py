import os
import sys
from google import genai
from google.genai import types
from dotenv import load_dotenv
from core.logger import logger

load_dotenv()


# We cache the verified model to avoid listing models on every call
_verified_model = None

def get_client() -> genai.Client:
    """Initializes and returns the Gemini client."""
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key or api_key == "your_api_key_here":
        logger.error("GEMINI_API_KEY environment variable not found or not set.")
        raise ValueError("GEMINI_API_KEY environment variable not found or not set. Please check your .env file.")
    
    try:
        client = genai.Client(api_key=api_key)
        logger.info("Gemini client initialized successfully.")
        return client
    except Exception as e:
        logger.error(f"Failed to initialize Gemini Client: {e}")
        raise RuntimeError(f"Failed to initialize Gemini Client: {e}")

def get_supported_model(client: genai.Client) -> str:
    """Detects the best available model supported by the current API key."""
    global _verified_model
    if _verified_model:
        return _verified_model

    # Order of preference
    candidate_models = [
        'gemini-3.5-flash',
        'gemini-3.5-flash-lite',
        'gemini-3.6-flash',
        'gemini-3.1-flash-lite',
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-1.5-flash'
    ]
    
    # Try listing models first to see what's available
    try:
        available_models = [m.name for m in client.models.list()]
        for cand in candidate_models:
            # Match models.list() names which usually look like models/gemini-2.5-flash
            if any(cand in m for m in available_models):
                logger.info(f"Dynamically detected supported model: {cand}")
                _verified_model = cand
                return cand
    except Exception as e:
        logger.warning(f"Failed to list models, falling back to candidate checks: {e}")

    # Fallback: probe model compatibility with a lightweight call
    for model_name in candidate_models:
        try:
            client.models.generate_content(
                model=model_name,
                contents="test",
                config=types.GenerateContentConfig(max_output_tokens=5)
            )
            logger.info(f"Model validation check passed for: {model_name}")
            _verified_model = model_name
            return model_name
        except Exception as e:
            logger.debug(f"Model validation check failed for {model_name}: {e}")
            continue

    # Default to gemini-2.5-flash if all checks fail
    logger.warning("All model checks failed. Defaulting to gemini-2.5-flash.")
    _verified_model = 'gemini-2.5-flash'
    return _verified_model

def generate_text(client: genai.Client, prompt: str, system_instruction: str = None) -> str:
    """Generates text using the Gemini model with error handling."""
    model_name = get_supported_model(client)
    try:
        config = types.GenerateContentConfig(
            temperature=0.7,
            system_instruction=system_instruction,
        )
        logger.debug(f"Generating content using model {model_name} with system instruction: {system_instruction}")
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config,
        )
        if not response or not response.text:
            raise ValueError("Received empty response from Gemini API.")
        return response.text
    except Exception as e:
        logger.error(f"API Error during generation with model {model_name}: {e}")
        raise RuntimeError(f"API Error during generation with model {model_name}: {e}")

