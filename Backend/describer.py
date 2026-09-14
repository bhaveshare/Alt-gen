from google import genai
from google.genai import types
import os
import requests
from dotenv import load_dotenv
import mimetypes

load_dotenv()

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def fetch_image_bytes(url: str) -> tuple[bytes,str]:
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    response = requests.get(url, timeout=10, headers=headers)
    response.raise_for_status()
    
    mime_type = response.headers.get("Content-Type","").split(";")[0].strip()
    if not mime_type or mime_type == "application/octet-stream":
        mime_type,_=mimetypes.guess_type(url)

    if not mime_type:
        mime_type = "image/jpeg"
    
    return response.content, mime_type

def describe_image(image_url: str) -> str:
    image_bytes,mime_type = fetch_image_bytes(image_url)
    response = client.models.generate_content(
        model="gemini-3.1-flash-lite",
        contents=[
            types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
            "Describe this image in one or two sentences as alt-text for a visually impaired person. Be specific and factual, avoid saying 'image of' or 'picture of'."
        ]
    )
    return response.text.strip()