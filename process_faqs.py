import csv
import json
import os

def process_faqs():
    faqs_db = {}
    csv_file = 'schemes_faqs.csv'
    js_file = 'faqs_db.js'

    if not os.path.exists(csv_file):
        print(f"Error: {csv_file} not found.")
        return

    print("Reading schemes_faqs.csv...")
    with open(csv_file, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            scheme_name = row.get('scheme_name', '').strip()
            question = row.get('question', '').strip()
            answer = row.get('answer', '').strip()
            
            if not scheme_name or not question:
                continue
                
            if scheme_name not in faqs_db:
                faqs_db[scheme_name] = []
                
            faqs_db[scheme_name].append({
                'q': question,
                'a': answer
            })

    print("Writing faqs_db.js...")
    with open(js_file, 'w', encoding='utf-8') as f:
        f.write("const faqsDatabase = ")
        json.dump(faqs_db, f, ensure_ascii=False, separators=(',', ':'))
        f.write(";")

    print(f"Successfully processed FAQs into {js_file}")

if __name__ == '__main__':
    process_faqs()
