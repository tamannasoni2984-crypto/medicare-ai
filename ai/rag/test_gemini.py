from dotenv import load_dotenv
from google import genai

# load environment variables from .env
load_dotenv()

# initiallize Gemini
client = genai.Client()

# print("Checking availabe Gemini models...\n")

# for model in client.models.list():
#     if "generateContent" in (model.supported_actions or []):
#         print(model.name)
# send a test prompt 
try:
    response = client.models.generate_content(
        model="gemini-flash-latest",
        contents="Explain what RAG means in two simple sentences."
    )
    print("\nSUCCESS! Gemini is working.")
    print("\nGemini Response:")
    print(response.text)

except Exception as error:
    print("\nGemini API error:")
    print(error)

finally:
    client.close()
