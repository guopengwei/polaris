import os

# httpx doesn't support socks:// scheme from ALL_PROXY without extras
os.environ.pop("ALL_PROXY", None)
os.environ.pop("all_proxy", None)

from google import genai
from google.genai import types

client = genai.Client(
    api_key="AIzaSyBLaf8hq2Ti1CnWj30pU_usDvhKGZ1-WGP",
    http_options=types.HttpOptions(
        base_url="https://gemini.dpath.ai",
    )
)

response = client.models.generate_content(
    model='gemini-3.1-flash-lite-preview',
    contents='如何治疗早期前列腺癌，可以在术前使用ADT吗'
)
print(response.text)
