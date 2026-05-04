from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import re

app = Flask(__name__)
CORS(app)

# Load schemes database
with open('schemes.json', 'r') as file:
    schemes_db = json.load(file)

# A simple Python-based Natural Language Processing (NLP) Model
# This acts as our AI Model to process user input
class GovtSchemeBotModel:
    def __init__(self, database):
        self.database = database
        self.categories = list(database.keys())
        # Keywords mapping for intent recognition
        self.intent_keywords = {
            "education": ["education", "school", "college", "study", "student", "scholarship", "loan"],
            "healthcare": ["health", "medical", "hospital", "disease", "treatment", "pregnant", "insurance", "ayushman"],
            "agriculture": ["agriculture", "farm", "crop", "kisan", "farmer", "tractor"],
            "business": ["business", "startup", "loan", "entrepreneur", "mudra", "company", "enterprise"],
            "housing": ["housing", "house", "home", "awas", "shelter", "building"]
        }
        
    def preprocess_text(self, text):
        # Convert to lowercase and remove punctuation
        text = text.lower()
        text = re.sub(r'[^\w\s]', '', text)
        return text.split()

    def predict_intent(self, text):
        tokens = self.preprocess_text(text)
        scores = {category: 0 for category in self.categories}
        
        # Scoring mechanism based on keyword overlap
        for category, keywords in self.intent_keywords.items():
            for token in tokens:
                if token in keywords:
                    scores[category] += 1
                    
        # If no score, return unknown
        if max(scores.values()) == 0:
            return "unknown"
            
        # Return category with highest score
        predicted_category = max(scores, key=scores.get)
        return predicted_category

    def get_response(self, text):
        text_lower = text.lower()
        
        # Specific Scheme Query matching (Rule-based bypass)
        if "pm-kisan" in text_lower or "kisan samman" in text_lower:
            return {
                "type": "specific",
                "html": """
                    <h3>PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)</h3>
                    <p>Income support of ₹6,000 per year in three equal installments.</p>
                    <h4>Eligibility Criteria:</h4>
                    <ul>
                        <li>Small and marginal farmer families.</li>
                        <li>Must possess cultivable landholding.</li>
                    </ul>
                """
            }
            
        # General Greeting
        if "hello" in text_lower or "hi" in text_lower or "menu" in text_lower:
             return {
                "type": "greeting",
                "html": """
                    <p>Hello! I am powered by a Python Backend now. Please select a category:</p>
                    <div class="quick-replies">
                        <button class="reply-btn" onclick="handleDynamicReply('Education')">Education</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Healthcare')">Healthcare</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Agriculture')">Agriculture</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Business')">Small Business</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Housing')">Housing</button>
                    </div>
                """
            }
            
        # Predict the intent using our NLP model
        intent = self.predict_intent(text)
        
        if intent == "unknown":
            return {
                "type": "unknown",
                "html": """
                    <p>I couldn't quite understand that. My Python AI model currently specializes in <strong>Education, Healthcare, Agriculture, Housing, and Small Business</strong>.</p>
                    <p>Could you please specify which domain you are interested in?</p>
                """
            }
            
        # Generate Response for recognized intent
        schemes = self.database[intent]
        response_html = f"<h3>Here are top schemes for {intent.capitalize()}:</h3>"
        for s in schemes:
            response_html += f'''
                <div class="scheme-card">
                    <h4>{s['name']}</h4>
                    <p><strong>Details:</strong> {s['desc']}</p>
                    <p><strong>Eligibility:</strong> {s['eligibility']}</p>
                </div>
            '''
        response_html += "<p>Would you like to explore another category?</p>"
        response_html += """
            <div class="quick-replies">
                <button class="reply-btn" onclick="handleDynamicReply('Main Menu')">Back to Menu</button>
            </div>
        """
        
        return {
            "type": "category",
            "html": response_html
        }

# Initialize model
bot_model = GovtSchemeBotModel(schemes_db)

@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    user_message = data.get("message", "")
    
    # Process message through the Python model
    response_data = bot_model.get_response(user_message)
    
    return jsonify({
        "status": "success",
        "response": response_data["html"]
    })

if __name__ == '__main__':
    print("GovAssist AI Python Backend is running on http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
