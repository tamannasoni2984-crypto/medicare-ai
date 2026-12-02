
from ai.rag.retriever import retrieve_information
from ai.rag.prompts import build_medical_prompt
from ai.rag.generator import generate_answer


MEDICAL_KEYWORDS = [
    "health", "medical", "medicine", "doctor", "hospital",
    "disease", "symptom", "treatment", "diagnosis",
    "diabetes", "cancer", "fever", "headache", "pain",
    "infection", "blood pressure", "heart", "lung",
    "kidney", "liver", "brain", "skin", "bone",
    "pregnancy", "mental health", "anxiety", "depression",
    "stress", "nutrition", "diet", "vitamin", "protein",
    "sleep", "allergy", "asthma", "cough", "cold", "flu",
    "virus", "bacteria", "wound", "injury", "blood test",
    "report", "prescription", "tablet", "dosage",
    "side effect", "vaccine", "exercise", "fitness",
    "hydration", "stomach", "digestive", "thyroid",
    "cholesterol", "stroke", "seizure", "surgery",
    "therapy", "breathing", "chest pain", "first aid",
    "emergency", "wellness", "migraine", "rash",
    "diarrhea", "vomiting", "constipation","hypertension",
    "high blood pressure","heart health","iron deficiency",
    "respiratory","respiratory disease",
]

EMERGENCY_KEYWORDS = [
    "severe chest pain",
    "chest pain and sweating",
    "difficulty breathing",
    "shortness of breath",
    "cannot breathe",
    "can't breathe",
    "unconscious",
    "not responding",
    "severe bleeding",
    "face drooping",
    "sudden weakness",
    "overdose",
    "severe allergic reaction",
    "anaphylaxis",
    "suicidal thoughts",
    "want to kill myself",
    "severe seizure"
]


def is_emergency(question):
    question = question.lower()
    return any(word in question for word in EMERGENCY_KEYWORDS)


def is_medical_question(question):
    question = question.lower()
    return any(word in question for word in MEDICAL_KEYWORDS)


def knowledge_base_fallback(retrieved_information):
    """Display retrieved educational information if Gemini is unavailable."""

    if not retrieved_information:
        return (
            "I couldn't find relevant information in my medical "
            "knowledge base. Please try another question or consult "
            "a qualified healthcare professional."
        )

    best_result = retrieved_information[0]

    source = best_result.get("source", "Medical knowledge base")
    content = best_result.get("content", "").strip()

    if not content:
        return (
            "I couldn't find useful medical information for this question. "
            "Please consult a qualified healthcare professional."
        )

    return (
        "MEDICARE AI - KNOWLEDGE BASE RESPONSE\n\n"
        "The AI generation service is temporarily unavailable. "
        "Here is the most relevant information available in our "
        "medical knowledge base:\n\n"
        f"{content[:2000]}\n\n"
        f"Source: {source}\n\n"
        "Note: This is educational information, not a medical "
        "diagnosis or a substitute for professional medical advice."
    )


def ask_question(question):

    if not question or not question.strip():
        return "Please enter a question."

    question = question.strip()

    if is_emergency(question):
        return (
            "URGENT MEDICAL WARNING\n\n"
            "Your symptoms may require immediate medical attention.\n\n"
            "Contact emergency services or visit the nearest "
            "emergency department immediately.\n\n"
            "In India, call 112 for emergency assistance. "
            "Do not wait for an AI response."
        )

    if not is_medical_question(question):
        return (
            "I'm MediCare AI, a medical-focused assistant.\n\n"
            "I can help with questions about diseases, symptoms, "
            "medicines, treatments, nutrition and healthcare."
        )

    try:
        retrieved_information = retrieve_information(question)

    except Exception as error:
        print("Retrieval error:", error)
        return (
            "I'm having trouble accessing my medical knowledge base. "
            "Please try again later."
        )

    if not retrieved_information:
        return (
            "I couldn't find relevant information in my medical "
            "knowledge base. Please consult a qualified healthcare "
            "professional for personal medical concerns."
        )

    prompt = build_medical_prompt(question, retrieved_information)

    try:
        answer = generate_answer(prompt)

        error_indicators = [
            "429",
            "quota exceeded",
            "resource_exhausted",
            "rate limit",
            "api error",
            "unable to generate an answer",
            "temporarily unavailable"
        ]

        if not answer or any(
            indicator in str(answer).lower()
            for indicator in error_indicators
        ):
            print("Using local knowledge base fallback.")
            return knowledge_base_fallback(retrieved_information)

        return str(answer)

    except Exception as error:
        print("Generation error:", error)
        print("Using local knowledge base fallback.")
        return knowledge_base_fallback(retrieved_information)


if __name__ == "__main__":
    question = input("Ask MediCare AI: ")
    print("\nMediCare AI Response:\n")
    print(ask_question(question))
