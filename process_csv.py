import csv
import json

def process():
    db = {
        "education": [],
        "healthcare": [],
        "agriculture": [],
        "business": [],
        "housing": [],
        "other": []
    }
    
    # Mapping CSV categories to our bot's categories
    cat_map = {
        "Education & Learning": "education",
        "Health & Wellness": "healthcare",
        "Agriculture,Rural & Environment": "agriculture",
        "Business & Entrepreneurship": "business",
        "Housing & Shelter": "housing"
    }

    try:
        files_to_process = ["schemes.csv", "updated_data.csv"]
        for file_name in files_to_process:
            try:
                with open(file_name, "r", encoding="utf-8") as f:
                    reader = csv.DictReader(f)
                    for row in reader:
                        # Find if the scheme matches any of our target categories
                        categories = row.get("categories", "")
                        
                        matched_cat = "other"
                        for csv_cat, bot_cat in cat_map.items():
                            if csv_cat in categories:
                                matched_cat = bot_cat
                                break
                        
                        if matched_cat:
                            # Clean up data
                            name = row.get("scheme_name", "Unknown Scheme").strip()
                            desc = row.get("brief_description", "No description available.").strip()
                            eligibility = row.get("eligibility", "Not specified.").strip()
                            
                            if not desc:
                                desc = row.get("detailed_description", "No description available.").strip()[:200] + "..."
                                
                            db[matched_cat].append({
                                "name": name,
                                "desc": desc,
                                "eligibility": eligibility
                            })
            except Exception as e:
                print(f"Error reading {file_name}: {e}")

        # Save to a Javascript file to avoid CORS issues when loading locally
        with open("schemes_db.js", "w", encoding="utf-8") as out_f:
            out_f.write("const schemeDatabase = ")
            json.dump(db, out_f, indent=4)
            out_f.write(";")
            
        print("Successfully processed schemes.csv and generated schemes_db.js")
        
        # Print counts
        for k, v in db.items():
            print(f"{k}: {len(v)} schemes")
            
    except Exception as e:
        print(f"Error processing CSV: {e}")

if __name__ == "__main__":
    process()
