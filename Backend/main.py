from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio
import requests
from describer import describe_image

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class ImageRequest(BaseModel):
    image_url: str

class ImageResponse(BaseModel):
    description: str

@app.post("/describe", response_model=ImageResponse)
async def describe(request: ImageRequest):
    try:
        description = await asyncio.to_thread(describe_image, request.image_url)
        return {"description": description}
    
    except requests.exceptions.ConnectionError:
        raise HTTPException(status_code=400, detail="Could not reach the image URL. Check that it is publicly accessible.")

    except requests.exceptions.Timeout:
        raise HTTPException(status_code=400, detail="Request to fetch the image timed out.")

    except requests.exceptions.HTTPError as e:
        raise HTTPException(status_code=400, detail=f"Image URL returned an error: {e.response.status_code}")

    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Gemini API error: {str(e)}")