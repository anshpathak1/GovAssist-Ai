// ============================================================
// GEMINI API CONFIGURATION
// Get your FREE API key from: https://aistudio.google.com/
// Replace the placeholder below with your actual key.
// ============================================================
const GEMINI_API_KEY = 'AIzaSyDv3hv3ihynz_PuFpANIJy71sEwXB0yLxA'; // <-- PASTE YOUR KEY HERE
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Calls the Gemini AI API to answer any question about Indian government schemes.
 * Uses a specialized system prompt to ensure focused, accurate responses.
 * @param {string} userQuery - The user's question in English
 * @returns {Promise<string>} - HTML-formatted response from Gemini
 */
async function fetchFromGeminiAI(userQuery) {
    const systemPrompt = `You are GovAssist AI, an expert assistant specializing exclusively in Indian Government Schemes, Yojanas, and welfare programs.

Your knowledge covers:
- All Central Government schemes (PM-KISAN, Ayushman Bharat, PM Awas Yojana, Mudra Yojana, Beti Bachao Beti Padhao, Sukanya Samriddhi, MGNREGA, NSP, etc.)
- All State Government schemes across all 28 states and 8 UTs of India
- Eligibility criteria, application processes, benefits, documents required
- Recent 2024-2025 schemes and policy updates

Response Rules (STRICT):
- If the query starts with [FIND_SPECIFIC]: the user is asking about ONE specific scheme by name. If you know that exact scheme, show ONLY that scheme's full details (name, description, eligibility, benefits, how to apply, official portal). If you do NOT know that specific scheme, say so clearly and then show 2-3 related schemes from the same domain.
- If the query starts with [FIND_RELATED]: the user's query didn't match any known scheme — show 2-3 relevant schemes from the closest matching domain.
- For all other queries, answer naturally.

Formatting Rules (STRICT):
- Respond ONLY with clean HTML suitable for embedding in a chat UI
- Use <h3> for scheme names, <p> for descriptions, <ul>/<li> for lists
- Wrap scheme details in: <div class="scheme-card"><h3>Name</h3><p><strong>Description:</strong> ...</p><p><strong>Eligibility:</strong> ...</p><p><strong>Benefits:</strong> ...</p><p><strong>Apply at:</strong> ...</p></div>
- End with a helpful follow-up question in a <p> tag
- If the question is NOT about Indian government schemes, respond: <p>I specialize only in Indian Government Schemes. Please ask me about any central or state government scheme, yojana, or welfare program.</p>
- NEVER include markdown, backticks, or raw JSON
- Keep answers concise but complete`;

    const requestBody = {
        system_instruction: {
            parts: [{ text: systemPrompt }]
        },
        contents: [{
            parts: [{ text: userQuery }]
        }],
        generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 1024
        }
    };

    try {
        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errData = await response.json();
            console.error('Gemini API Error:', errData);
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        
        // Clean up any accidental markdown fences
        const cleanHtml = rawText.replace(/```html/g, '').replace(/```/g, '').trim();
        return cleanHtml;

    } catch (err) {
        console.error('Gemini fetch failed:', err);
        return `<p>⚠️ I couldn't reach the AI service right now. Please check your internet connection or try again. Your local scheme database is still active — try searching for a specific category like <strong>Education</strong>, <strong>Healthcare</strong>, or <strong>Agriculture</strong>.</p>`;
    }
}


/**
 * Fetches a scheme-specific, step-by-step application guide + required documents
 * from Gemini AI and returns an HTML string ready for embedding.
 * @param {string} schemeName - Full name of the government scheme
 * @returns {Promise<string>} - HTML-formatted guide
 */
async function fetchApplicationGuide(schemeName) {
    const prompt = `You are GovAssist AI. A user has been found ELIGIBLE for the Indian government scheme: "${schemeName}".

Provide a clear, practical guide with TWO sections:
1. Step-by-Step Application Procedure (numbered list of 5-8 specific steps for THIS scheme, including portal URLs if known)
2. Required Documents (bullet list of documents needed to apply)

Formatting rules:
- Respond ONLY with clean HTML for embedding in a chat UI
- Use this structure exactly:
  <div class="application-guide">
    <div class="guide-section steps-section">
      <h4><i class="fa-solid fa-list-ol"></i> Step-by-Step Application</h4>
      <ol class="guide-steps">...numbered steps...</ol>
    </div>
    <div class="guide-section docs-section">
      <h4><i class="fa-solid fa-file-lines"></i> Required Documents</h4>
      <ul class="guide-docs">...document items...</ul>
    </div>
  </div>
- Each <li> in steps should be a concrete, actionable instruction
- Each <li> in documents should name the exact document
- NEVER add markdown, backticks, or extra prose outside the div
- Keep each step concise (1-2 sentences max)`;

    try {
        const requestBody = {
            system_instruction: { parts: [{ text: 'You are GovAssist AI, expert on Indian government schemes.' }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 800 }
        };
        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) throw new Error(`API ${response.status}`);
        const data = await response.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return raw.replace(/```html/g, '').replace(/```/g, '').trim();
    } catch (err) {
        console.error('fetchApplicationGuide failed:', err);
        // Fallback generic guide
        return `<div class="application-guide">
            <div class="guide-section steps-section">
                <h4><i class="fa-solid fa-list-ol"></i> Step-by-Step Application</h4>
                <ol class="guide-steps">
                    <li>Visit the official government portal for the scheme's managing department.</li>
                    <li>Register or log in using your Aadhaar card and linked mobile number.</li>
                    <li>Search for <strong>${schemeName}</strong> and open the application form.</li>
                    <li>Fill in all personal, financial, and occupation details accurately.</li>
                    <li>Upload scanned copies of the required documents.</li>
                    <li>Review and submit the form — note your Application Reference Number.</li>
                    <li>Track your application status on the portal using your reference number.</li>
                </ol>
            </div>
            <div class="guide-section docs-section">
                <h4><i class="fa-solid fa-file-lines"></i> Required Documents</h4>
                <ul class="guide-docs">
                    <li>Aadhaar Card (Applicant)</li>
                    <li>Bank Account Passbook / Cancelled Cheque</li>
                    <li>Income Certificate (from competent authority)</li>
                    <li>Caste Certificate (if applicable)</li>
                    <li>Residence / Domicile Proof</li>
                    <li>Passport-size Photograph</li>
                    <li>Mobile number linked to Aadhaar</li>
                </ul>
            </div>
        </div>`;
    }
}

// ============================================================
// CUSTOM DIALOG HELPERS (replaces native confirm / alert)
// ============================================================

/**
 * Shows a sleek custom confirm modal (ChatGPT-style).
 * Returns a Promise<boolean> — true if confirmed, false if cancelled.
 */
function showConfirm({ title = 'Are you sure?', message = '', confirmText = 'Confirm', confirmColor = '#ef4444' } = {}) {
    return new Promise((resolve) => {
        const overlay  = document.getElementById('custom-modal-overlay');
        const titleEl  = document.getElementById('custom-modal-title');
        const msgEl    = document.getElementById('custom-modal-message');
        const btnOk    = document.getElementById('custom-modal-confirm');
        const btnCancel= document.getElementById('custom-modal-cancel');

        titleEl.textContent   = title;
        msgEl.innerHTML       = message;
        btnOk.textContent     = confirmText;
        btnOk.style.background= confirmColor;

        overlay.style.display = 'flex';

        // Clone buttons to remove old listeners
        const newOk     = btnOk.cloneNode(true);
        const newCancel = btnCancel.cloneNode(true);
        btnOk.replaceWith(newOk);
        btnCancel.replaceWith(newCancel);

        newOk.style.background = confirmColor;

        function close(result) {
            overlay.style.display = 'none';
            resolve(result);
        }

        newOk.addEventListener('click',     () => close(true));
        newCancel.addEventListener('click', () => close(false));
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(false); }, { once: true });
    });
}

/**
 * Shows a brief toast notification (replaces native alert).
 * @param {string} message  - Text to display
 * @param {'info'|'success'|'error'} type - Controls left-border accent color
 * @param {number} duration - Auto-hide after ms (default 3000)
 */
function showToast(message, type = 'info', duration = 3000) {
    const toast = document.getElementById('custom-toast');
    if (!toast) { console.log(message); return; }

    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const colors = { success: '#22c55e', error: '#ef4444', info: 'var(--accent-orange, #f97316)' };

    toast.innerHTML = `<span style="margin-right:8px;">${icons[type] || icons.info}</span>${message}`;
    toast.style.borderLeft = `4px solid ${colors[type] || colors.info}`;
    toast.style.display = 'block';
    toast.style.animation = 'none';
    void toast.offsetWidth; // reflow to restart animation
    toast.style.animation = 'toastIn 0.2s ease';

    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => { toast.style.display = 'none'; }, duration);
}

document.addEventListener('DOMContentLoaded', () => {

    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatMessages = document.getElementById('chat-messages');
    const historyList = document.getElementById('history-list');

    // schemeDatabase is now loaded from schemes_db.js

    // State
    let currentUser = null;
    let isAdmin = false;
    let currentChatId = null;
    let currentLanguage = 'English';
    let currentContextCategory = null;
    let currentContextScheme = null;

    // Load custom schemes from localStorage
    try {
        const customSchemesRaw = localStorage.getItem('govassist_custom_schemes');
        if (customSchemesRaw) {
            const customSchemes = JSON.parse(customSchemesRaw);
            customSchemes.forEach(sc => {
                const cat = sc._category || 'Other';
                if (!schemeDatabase[cat]) {
                    schemeDatabase[cat] = [];
                }
                // Avoid duplicates by name
                const exists = schemeDatabase[cat].find(s => s.name === sc.name);
                if (!exists) {
                    schemeDatabase[cat].push(sc);
                }
            });
        }
    } catch(e) {
        console.error("Error loading custom schemes", e);
    }

    const langMap = {
        'English': 'en',
        'Hindi': 'hi',
        'Bengali': 'bn',
        'Telugu': 'te',
        'Marathi': 'mr',
        'Tamil': 'ta',
        'Urdu': 'ur',
        'Gujarati': 'gu',
        'Kannada': 'kn',
        'Odia': 'or',
        'Malayalam': 'ml',
        'Punjabi': 'pa'
    };

    async function translateHTML(htmlString, targetLanguage) {
        const targetLangCode = langMap[targetLanguage] || 'en';

        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');
        
        const textNodes = [];
        const walk = document.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while(node = walk.nextNode()) {
            if(node.nodeValue.trim() !== '') {
                textNodes.push(node);
            }
        }

        if (textNodes.length === 0) return htmlString;

        const translatePromise = async (text) => {
            try {
                const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLangCode}&dt=t&q=${encodeURIComponent(text)}`);
                const data = await response.json();
                return data[0].map(item => item[0]).join('');
            } catch (e) {
                console.error("Translation error", e);
                return text;
            }
        };

        const translatedTexts = await Promise.all(textNodes.map(n => translatePromise(n.nodeValue)));
        
        for(let i=0; i<textNodes.length; i++) {
            textNodes[i].nodeValue = translatedTexts[i];
        }
        
        return doc.body.innerHTML;
    }

    // Default welcome message (Category Selection)
    const welcomeHtml = `
        <p>Hello I am <strong>GovAssist AI</strong>.</p>
        <p>To get started, please select a category you are interested in:</p>
        <div class="quick-replies">
            <button class="reply-btn category-btn" data-category="Education">Education</button>
            <button class="reply-btn category-btn" data-category="Healthcare">Healthcare</button>
            <button class="reply-btn category-btn" data-category="Agriculture">Agriculture</button>
            <button class="reply-btn category-btn" data-category="Business">Small Business</button>
            <button class="reply-btn category-btn" data-category="Housing">Housing</button>
        </div>
    `;

    // Initialize UI but don't do much until authenticated
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = userInput.value.trim();
        if (message === '' || !currentUser) return;

        // Start a new chat if none is active
        if (!currentChatId) {
            createNewChatSession(message);
        }

        // 1. Add user message
        addMessage(message, 'user', false, true);
        userInput.value = '';
        updateSessionTimestamp();

        // Translate user message to English to understand intent if not English
        let englishMessage = message;
        if (currentLanguage !== 'English' && langMap[currentLanguage]) {
             try {
                const targetLangCode = langMap[currentLanguage];
                // Translate FROM current language TO English
                const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${targetLangCode}&tl=en&dt=t&q=${encodeURIComponent(message)}`);
                const data = await response.json();
                englishMessage = data[0].map(item => item[0]).join('');
             } catch (err) {
                console.error("Failed to translate user input to English", err);
             }
        }

        // 2. Simulate AI Processing
        simulateAIResponse(englishMessage);
    });

    // --- Speech Recognition ---
    const micBtn = document.getElementById('mic-btn');
    let recognition = null;
    let isRecording = false;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true; 

        recognition.onstart = () => {
            isRecording = true;
            micBtn.classList.add('recording');
            micBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            userInput.placeholder = "Listening...";
        };

        recognition.onresult = (event) => {
            let currentTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                currentTranscript += event.results[i][0].transcript;
            }
            // Keep appending to existing value if it was already populated
            if (event.results[event.resultIndex].isFinal) {
               userInput.value = currentTranscript;
            } else {
               userInput.value = currentTranscript;
            }
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            stopRecording();
        };

        recognition.onend = () => {
            stopRecording();
        };

        if (micBtn) {
            micBtn.addEventListener('click', () => {
                if (isRecording) {
                    stopRecording();
                } else {
                    if (langMap[currentLanguage]) {
                        recognition.lang = langMap[currentLanguage] + '-IN'; 
                    } else {
                        recognition.lang = 'en-IN';
                    }
                    userInput.value = ''; // clear input before recording
                    recognition.start();
                }
            });
        }

        function stopRecording() {
            if (isRecording) {
                recognition.stop();
            }
            isRecording = false;
            if (micBtn) {
                micBtn.classList.remove('recording');
                micBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
            }
            userInput.placeholder = "Type your message here...";
        }
    } else {
        if (micBtn) micBtn.style.display = 'none';
    }

    // --- PDF Upload Logic ---
    const pdfUpload = document.getElementById('pdf-upload');
    if (pdfUpload) {
        pdfUpload.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            if (!currentChatId) {
                createNewChatSession(`Uploaded ${file.name}`);
            }

            addMessage(`📄 Uploaded PDF: <strong>${file.name}</strong><br><small>Extracting text and analyzing...</small>`, 'user', true, true);
            updateSessionTimestamp();
            
            const typingIndicator = addMessage('<div class="typing-indicator"><span></span><span></span><span></span></div>', 'ai', true, false);

            try {
                const arrayBuffer = await file.arrayBuffer();
                const typedarray = new Uint8Array(arrayBuffer);
                const pdf = await pdfjsLib.getDocument(typedarray).promise;
                let fullText = '';
                
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += pageText + ' ';
                }
                
                typingIndicator.remove();
                
                if (fullText.trim() === '') {
                    addMessage("I extracted the PDF, but it seems to be empty or contains only scanned images.", 'ai', false, true);
                    return;
                }

                // Match schemes from the extracted text
                let matchedSchemes = findSpecificSchemes(fullText);
                
                if (matchedSchemes && matchedSchemes.length > 0) {
                    let responseHtml = `<p>I have extracted the text from your document! Based on the content, it appears to be related to the following schemes:</p>`;
                    let count = 0;
                    for (let s of matchedSchemes) {
                        if (count >= 3) break;
                        let safeName = s.name.replace(/'/g, "\\'");
                        responseHtml += `
                            <div class="scheme-card" style="cursor: pointer; transition: border-color 0.2s;" onmouseover="this.style.borderColor='var(--accent-orange)'" onmouseout="this.style.borderColor='var(--border-color)'" onclick="window.selectSpecificScheme('${safeName}')">
                                <h3>${s.name}</h3>
                                <p><strong>Description:</strong> ${s.desc}</p>
                            </div>
                        `;
                        count++;
                    }
                    responseHtml += `<p>Is there anything specific you would like to know about these?</p>`;
                    addMessage(responseHtml, 'ai', true, true);
                } else {
                    addMessage(`I successfully extracted the text from the document, but I couldn't find a direct match to the government schemes in my database. The document discusses: <br><em>"${fullText.substring(0, 150)}..."</em>`, 'ai', true, true);
                }
                
            } catch (err) {
                console.error("PDF Parsing error", err);
                typingIndicator.remove();
                addMessage("Sorry, I couldn't read that PDF. It might be corrupted or password protected.", 'ai', false, true);
            }
            
            pdfUpload.value = '';
        });
    }

    chatMessages.addEventListener('click', (e) => {
        // Category selection
        const categoryBtn = e.target.closest('.reply-btn');
        if (categoryBtn && categoryBtn.hasAttribute('data-category')) {
            const category = categoryBtn.getAttribute('data-category');
            const text = categoryBtn.innerText;
            
            if (!currentChatId) createNewChatSession(`Exploring ${text}`);
            
            translateHTML(`I want to know about ${category} schemes.`, currentLanguage).then(userMsg => {
                addMessage(userMsg, 'user', false, true);
            });
            updateSessionTimestamp();
            simulateAIResponse(category, true);
            
            // Hide current quick replies
            const parent = categoryBtn.closest('.quick-replies');
            if(parent) parent.style.display = 'none';
        }
    });

    function setupQuickReplies() {
        // Functionality moved to event delegation
    }

    function addMessage(text, sender, rawHtml = false, save = false) {
        const welcomeScreen = chatMessages.querySelector('.welcome-screen');
        if (welcomeScreen) {
            welcomeScreen.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', sender);

        let icon = sender === 'user' ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';
        let contentHtml = rawHtml ? text : `<p>${text}</p>`;

        messageDiv.innerHTML = `
            <div class="avatar">${icon}</div>
            <div class="message-content">
                ${contentHtml}
            </div>
        `;

        chatMessages.appendChild(messageDiv);
        scrollToBottom();

        if (save && currentChatId) {
            saveMessageToHistory(currentChatId, { text, sender, rawHtml });
        }

        return messageDiv;
    }

    function simulateAIResponse(input, isCategoryExact = false) {
        const typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'ai', 'typing-indicator-msg');
        typingDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="message-content">
                <div class="typing-indicator">
                    <div class="dot"></div>
                    <div class="dot"></div>
                    <div class="dot"></div>
                </div>
            </div>
        `;
        chatMessages.appendChild(typingDiv);
        scrollToBottom();

        setTimeout(async () => {
            let responseHtml = '';
            let inputLower = input.toLowerCase();

            let specificSchemes = !isCategoryExact ? findSpecificSchemes(inputLower) : null;
            let isGenericCategoryQuery = matchesCategory(inputLower) && inputLower.split(/\s+/).length <= 3;
            let showCategory = isCategoryExact || isGenericCategoryQuery || (matchesCategory(inputLower) && (!specificSchemes || specificSchemes.length === 0));

            if (showCategory) {
                let categoryKey = isCategoryExact ? inputLower : getCategory(inputLower);
                if (schemeDatabase[categoryKey]) {
                    currentContextCategory = categoryKey;
                    responseHtml = `<h3>Here are some top schemes for ${capitalize(categoryKey)}:</h3>`;
                    
                    // Show only top 5 random schemes to avoid overwhelming the user
                    const allSchemes = schemeDatabase[categoryKey] || [];
                    const selectedSchemes = allSchemes.sort(() => 0.5 - Math.random()).slice(0, 5);
                    
                    selectedSchemes.forEach(scheme => {
                        let safeName = scheme.name.replace(/'/g, "\\'");
                        let shortDesc = (scheme.desc || '').substring(0, 120) + '...';
                        responseHtml += `
                            <div class="scheme-card" style="cursor: pointer; transition: border-color 0.2s;" onmouseover="this.style.borderColor='var(--accent-orange)'" onmouseout="this.style.borderColor='var(--border-color)'" onclick="window.selectSpecificScheme('${safeName}')">
                                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                    <h4 style="margin-top: 0; width: 80%;">${scheme.name}</h4>
                                    <button onclick="event.stopPropagation(); window.toggleBookmark('${safeName}')" style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; font-size:18px;" title="Bookmark Scheme"><i class="fa-regular fa-bookmark"></i></button>
                                </div>
                                <p style="margin-bottom: 8px; color: var(--text-secondary);">${shortDesc}</p>
                                <div style="display:flex; justify-content:flex-end;">
                                    <label style="font-size:13px; color:var(--text-secondary); cursor:pointer;" onclick="event.stopPropagation();">
                                        <input type="checkbox" onchange="window.toggleCompare('${safeName}')"> Compare
                                    </label>
                                </div>
                            </div>
                        `;
                    });
                    responseHtml += `<p>Would you like to know more about any specific scheme or explore another category?</p>`;
                    
                    responseHtml += `
                        <div class="quick-replies">
                            <button class="reply-btn" data-category="Healthcare">Explore Healthcare</button>
                            <button class="reply-btn" data-category="Agriculture">Explore Agriculture</button>
                            <button class="reply-btn" data-category="Main Menu">Back to Categories</button>
                        </div>
                    `;
                }
            } else if (inputLower.includes('how to apply') || inputLower.includes('application process') || inputLower.includes('apply for')) {
                let targetScheme = currentContextScheme;
                if (specificSchemes && specificSchemes.length > 0) {
                    targetScheme = specificSchemes[0];
                }

                if (targetScheme) {
                    currentContextCategory = targetScheme._category;
                    currentContextScheme = targetScheme;
                    responseHtml = `<h3>Application Process for ${targetScheme.name}</h3>`;
                    let steps = targetScheme.process || targetScheme.application_process || targetScheme.applicationProcess;
                    if (steps) {
                        responseHtml += `<p style="white-space: pre-wrap;">${steps}</p>`;
                    } else {
                        responseHtml += `
                            <p>To apply for this scheme, generally follow these steps:</p>
                            <ol>
                                <li>Visit the official government portal for the respective department.</li>
                                <li>Check if you meet all eligibility criteria.</li>
                                <li>Register yourself using your Aadhaar card and mobile number.</li>
                                <li>Fill out the online application form and upload necessary documents.</li>
                                <li>Submit and note your application reference number.</li>
                            </ol>
                        `;
                    }
                } else {
                    responseHtml = `<p>Could you please specify which scheme you would like to apply for? For example: "How to apply for PM-KISAN?"</p>`;
                }
            } else if (inputLower.includes('am i eligible') || inputLower.includes('eligibility for') || inputLower.includes('eligible for')) {
                let targetScheme = currentContextScheme;
                if (specificSchemes && specificSchemes.length > 0) {
                    targetScheme = specificSchemes[0];
                }

                if (targetScheme) {
                    currentContextCategory = targetScheme._category;
                    currentContextScheme = targetScheme;
                    
                    responseHtml = `
                        <p>You asked about eligibility for:</p>
                        <div class="scheme-card">
                            <h3 style="margin-top:0;">${targetScheme.name}</h3>
                            <p><strong>Description:</strong> ${targetScheme.desc}</p>
                        </div>
                        <p>Would you like to check if you are eligible for this scheme right now?</p>
                        <div class="quick-replies">
                            <button class="reply-btn" onclick="window.startEligibilityCheck()">Yes, check eligibility</button>
                            <button class="reply-btn" data-category="Main Menu">No, explore others</button>
                        </div>
                    `;
                } else {
                    responseHtml = `<p>I couldn't find the specific scheme you are asking about in my database. Could you please double-check the name or specify the domain?</p>`;
                }
            } else if (specificSchemes && specificSchemes.length > 0) {
                currentContextCategory = specificSchemes[0]._category;

                // --- EXACT / HIGH-CONFIDENCE SINGLE MATCH: show full details immediately ---
                const topScore = specificSchemes[0]._score || 0;
                const isExactSingleMatch = specificSchemes.length === 1 ||
                    (specificSchemes[0]._score >= 100 && (!specificSchemes[1] || specificSchemes[1]._score < 80));

                if (isExactSingleMatch) {
                    // Show full scheme details right away — no need to click
                    const scheme = specificSchemes[0];
                    currentContextScheme = scheme;
                    let safeName = scheme.name.replace(/'/g, "\\'");
                    responseHtml = `
                        <div class="scheme-card">
                            <h3 style="margin-top:0;">${scheme.name}</h3>
                            <p><strong>Description:</strong> ${scheme.desc || 'N/A'}</p>
                            ${scheme.eligibility ? `<p><strong>Eligibility:</strong> ${scheme.eligibility}</p>` : ''}
                            ${scheme.benefits ? `<p><strong>Benefits:</strong> ${scheme.benefits}</p>` : ''}
                            ${scheme.process || scheme.application_process ? `<p><strong>How to Apply:</strong> ${scheme.process || scheme.application_process}</p>` : ''}
                            <div style="display:flex; gap:10px; margin-top:12px; flex-wrap:wrap;">
                                <button onclick="window.toggleBookmark('${safeName}')" style="background:transparent; border:1px solid var(--border-color); padding:6px 12px; border-radius:8px; font-size:13px; cursor:pointer; color:var(--text-primary);"><i class="fa-regular fa-bookmark"></i> Bookmark</button>
                                <button onclick="window.generateChecklistPDF('${safeName}')" class="auth-btn" style="width:auto;margin:0;padding:6px 12px;font-size:13px;"><i class="fa-solid fa-file-pdf"></i> Download Checklist</button>
                            </div>
                        </div>
                        <p>Would you like to check your eligibility for this scheme?</p>
                        <div class="quick-replies">
                            <button class="reply-btn" onclick="window.startEligibilityCheck()">Check Eligibility</button>
                            <button class="reply-btn" data-category="Main Menu">Back to Menu</button>
                        </div>
                    `;
                } else {
                    // Multiple partial matches — show list so user can pick
                    responseHtml = `<h3>I found the following schemes matching your query:</h3>`;
                    let displayCount = Math.min(specificSchemes.length, 5);
                    for (let i = 0; i < displayCount; i++) {
                        let scheme = specificSchemes[i];
                        let safeName = scheme.name.replace(/'/g, "\\'");
                        let shortDesc = (scheme.desc || '').substring(0, 120) + '...';
                        responseHtml += `
                            <div class="scheme-card" style="cursor: pointer; transition: border-color 0.2s;" onmouseover="this.style.borderColor='var(--accent-orange)'" onmouseout="this.style.borderColor='var(--border-color)'" onclick="window.selectSpecificScheme('${safeName}')">
                                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                    <h4 style="margin-top: 0; width: 80%;">${scheme.name}</h4>
                                    <button onclick="event.stopPropagation(); window.toggleBookmark('${safeName}')" style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; font-size:18px;" title="Bookmark Scheme"><i class="fa-regular fa-bookmark"></i></button>
                                </div>
                                <p style="margin-bottom: 8px; color: var(--text-secondary);">${shortDesc}</p>
                                <div style="display:flex; justify-content:flex-end;">
                                    <label style="font-size:13px; color:var(--text-secondary); cursor:pointer;" onclick="event.stopPropagation();">
                                        <input type="checkbox" onchange="window.toggleCompare('${safeName}')"> Compare
                                    </label>
                                </div>
                            </div>
                        `;
                    }
                    if (specificSchemes.length > 5) {
                        responseHtml += `<p>Found ${specificSchemes.length} schemes. Showing top 5.</p>`;
                    }
                }
            } else if (inputLower.includes('more') || inputLower.includes('other') || inputLower.includes('another')) {
                if (currentContextCategory && schemeDatabase[currentContextCategory]) {
                    responseHtml = `<h3>Here are some more schemes for ${capitalize(currentContextCategory)}:</h3>`;
                    
                    const allSchemes = schemeDatabase[currentContextCategory] || [];
                    const selectedSchemes = allSchemes.sort(() => 0.5 - Math.random()).slice(0, 5);
                    
                    selectedSchemes.forEach(scheme => {
                        let safeName = scheme.name.replace(/'/g, "\\'");
                        responseHtml += `
                            <div class="scheme-card" style="cursor: pointer; transition: border-color 0.2s;" onmouseover="this.style.borderColor='var(--accent-orange)'" onmouseout="this.style.borderColor='var(--border-color)'" onclick="window.selectSpecificScheme('${safeName}')">
                                <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                    <h4 style="margin-top: 0; width: 80%;">${scheme.name}</h4>
                                    <button onclick="event.stopPropagation(); window.toggleBookmark('${safeName}')" style="background:transparent; border:none; color:var(--text-secondary); cursor:pointer; font-size:18px;" title="Bookmark Scheme"><i class="fa-regular fa-bookmark"></i></button>
                                </div>
                                <p style="font-size: 13px;"><strong>Details:</strong> ${scheme.desc}</p>
                                <p style="font-size: 13px;"><strong>Eligibility:</strong> ${scheme.eligibility}</p>
                                <div style="display:flex; justify-content:flex-end; align-items:center;">
                                    <label style="font-size:13px; color:var(--text-secondary); cursor:pointer;" onclick="event.stopPropagation();">
                                        <input type="checkbox" onchange="window.toggleCompare('${safeName}')"> Compare
                                    </label>
                                </div>
                            </div>
                        `;
                    });
                    responseHtml += `<p>Would you like to know more about any specific scheme or explore another category?</p>`;
                    responseHtml += `
                        <div class="quick-replies">
                            <button class="reply-btn" data-category="Main Menu">Back to Categories</button>
                        </div>
                    `;
                } else {
                    responseHtml = `
                        <p>I am not sure which domain you want more of. Please select a specific category first:</p>
                        <div class="quick-replies">
                            <button class="reply-btn" data-category="Education">Education</button>
                            <button class="reply-btn" data-category="Healthcare">Healthcare</button>
                            <button class="reply-btn" data-category="Agriculture">Agriculture</button>
                            <button class="reply-btn" data-category="Business">Small Business</button>
                            <button class="reply-btn" data-category="Housing">Housing</button>
                        </div>
                    `;
                }
            } else if (inputLower.includes('pm-kisan') || inputLower.includes('kisan')) {
                currentContextCategory = 'agriculture';
                responseHtml = `
                    <h3>PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)</h3>
                    <p>Under this scheme, income support of ₹6,000 per year in three equal installments is provided to all land-holding farmer families.</p>
                    <h4>Eligibility Criteria:</h4>
                    <ul>
                        <li>Small and marginal farmer families.</li>
                        <li>Must possess cultivable landholding in their name.</li>
                        <li>Should not fall under exclusion categories (e.g., institutional landholders, professionals, taxpayers).</li>
                    </ul>
                    <p>Would you like to check documents required for this?</p>
                `;
            } else if (inputLower.includes('hello') || inputLower.includes('hi') || inputLower.includes('menu')) {
                 responseHtml = `
                    <p>Hello again! Please select a category you are interested in:</p>
                    <div class="quick-replies">
                        <button class="reply-btn" onclick="handleDynamicReply('Education')">Education</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Healthcare')">Healthcare</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Agriculture')">Agriculture</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Business')">Small Business</button>
                        <button class="reply-btn" onclick="handleDynamicReply('Housing')">Housing</button>
                    </div>
                `;
            } else {
                // ✨ GEMINI AI FALLBACK: Query is not in local DB — ask Gemini AI
                const typingContent = typingDiv.querySelector('.message-content');
                if (typingContent) {
                    typingContent.innerHTML = `
                        <div style="display:flex; align-items:center; gap:10px; color:var(--text-secondary); font-size:13px;">
                            <div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
                            <span>Searching India's scheme database via AI...</span>
                        </div>
                    `;
                }

                // Detect if user is asking about a SPECIFIC scheme by name
                // Words remaining after stripping generic words are likely a scheme name
                const genericWords = ['scheme', 'yojana', 'yojna', 'the', 'a', 'an', 'about', 'details', 'know', 'tell', 'me', 'what', 'is', 'i', 'want', 'to', 'for', 'of', 'in', 'and', 'show', 'give', 'information', 'please', 'can', 'you', 'my', 'more', 'other', 'another', 'any', 'some', 'am', 'eligible', 'eligibility', 'check', 'how', 'do', 'does'];
                const queryWords = inputLower.replace(/[^\w\s-]/g, '').split(/\s+/).filter(w => !genericWords.includes(w) && w.length > 1);
                const looksLikeSpecificScheme = queryWords.length >= 1 && queryWords.length <= 6;

                let geminiQuery;
                if (currentContextScheme) {
                    // User is asking a follow-up question about a previously selected scheme
                    geminiQuery = `Regarding the Indian government scheme "${currentContextScheme.name}": ${input}`;
                } else if (looksLikeSpecificScheme) {
                    // User typed a specific scheme/yojana name — ask Gemini to show ONLY that scheme
                    geminiQuery = `[FIND_SPECIFIC] Tell me about the Indian government scheme or yojana: "${queryWords.join(' ')}". If this exact scheme exists, show its full details only. If it does not exist, say so and suggest 2-3 related schemes.`;
                } else {
                    // Vague query — ask Gemini for related schemes
                    geminiQuery = `[FIND_RELATED] ${input}. Show 2-3 relevant Indian government schemes related to this topic.`;
                }

                const geminiHtml = await fetchFromGeminiAI(geminiQuery);

                responseHtml = `
                    ${geminiHtml}
                    <div class="quick-replies">
                        <button class="reply-btn" data-category="Education">Education Schemes</button>
                        <button class="reply-btn" data-category="Healthcare">Healthcare Schemes</button>
                        <button class="reply-btn" data-category="Agriculture">Agriculture Schemes</button>
                        <button class="reply-btn" data-category="Main Menu">Back to Menu</button>
                    </div>
                `;
            }

            let translatedResponseHtml = await translateHTML(responseHtml, currentLanguage);
            typingDiv.remove();
            addMessage(translatedResponseHtml, 'ai', true, true);
            setupQuickReplies();

        }, 1000); // 1 second delay
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Helper functions
    function findSpecificSchemes(input) {
        let inputLower = input.toLowerCase().trim();
        
        let stateFilter = null;
        let match = inputLower.match(/in\s+([a-z]+)/);
        if (match) {
            stateFilter = match[1];
        }

        inputLower = inputLower.replace(/[^\w\s-]/g, '');
        
        const genericWords = ['scheme', 'yojana', 'yojna', 'the', 'a', 'an', 'about', 'details', 'know', 'tell', 'me', 'what', 'is', 'i', 'want', 'to', 'for', 'of', 'in', 'and', 'show', 'give', 'information', 'please', 'can', 'you', 'my', 'more', 'other', 'another', 'any', 'some', 'am', 'eligible', 'eligibility', 'check', 'how', 'do', 'does'];
        
        let words = inputLower.split(/\s+/).filter(w => !genericWords.includes(w) && w.length > 1);
        
        if (words.length === 0 && !stateFilter) return null;
        
        let foundSchemes = [];
        for (let category in schemeDatabase) {
            let schemes = schemeDatabase[category];
            if (!schemes) continue;
            for (let i = 0; i < schemes.length; i++) {
                let schemeNameLower = schemes[i].name.toLowerCase();
                let schemeDescLower = schemes[i].desc ? schemes[i].desc.toLowerCase() : '';
                let schemeEligLower = schemes[i].eligibility ? schemes[i].eligibility.toLowerCase() : '';
                let schemeStateLower = schemes[i].state ? schemes[i].state.toLowerCase() : '';
                
                let fullString = words.join(' ');
                let exactNameMatch = schemeNameLower.includes(fullString);
                let exactDescMatch = schemeDescLower.includes(fullString) || schemeEligLower.includes(fullString);
                
                let nameMatchCount = 0;
                let descMatchCount = 0;
                
                for (let w of words) {
                    if (schemeNameLower.includes(w)) nameMatchCount++;
                    if (schemeDescLower.includes(w) || schemeEligLower.includes(w)) descMatchCount++;
                }
                
                let isMatch = false;
                let score = 0;

                let stateMatches = false;
                if (stateFilter) {
                    if (schemeStateLower.includes(stateFilter) || schemeDescLower.includes(stateFilter) || schemeNameLower.includes(stateFilter)) {
                        stateMatches = true;
                        score += 50;
                    }
                }

                if (exactNameMatch || nameMatchCount >= Math.min(2, Math.max(1, words.length))) {
                    isMatch = true;
                    score += exactNameMatch ? 100 : (nameMatchCount * 10);
                } else if (exactDescMatch) {
                    isMatch = true;
                    score += 50;
                } else if (words.length > 0 && descMatchCount >= words.length) {
                    isMatch = true;
                    score += descMatchCount * 2;
                }
                
                if (stateFilter && !stateMatches) {
                    isMatch = false; 
                } else if (stateFilter && stateMatches && words.length <= 1) {
                    isMatch = true; 
                }
                
                if (isMatch) {
                    if (!foundSchemes.find(item => item.scheme.name === schemes[i].name)) {
                        let matchedScheme = { ...schemes[i] };
                        matchedScheme._category = category;
                        foundSchemes.push({
                            scheme: matchedScheme,
                            score: score
                        });
                    }
                }
            }
        }
        
        if (foundSchemes.length > 0) {
            foundSchemes.sort((a, b) => b.score - a.score);
            return foundSchemes.map(item => {
                item.scheme._score = item.score; // expose score on the object
                return item.scheme;
            });
        }
        return null;
    }

    function matchesCategory(input) {
        const cats = ['education', 'health', 'agriculture', 'business', 'housing'];
        return cats.some(c => input.includes(c));
    }

    function getCategory(input) {
        if(input.includes('education')) return 'education';
        if(input.includes('health')) return 'healthcare';
        if(input.includes('agriculture') || input.includes('farm')) return 'agriculture';
        if(input.includes('business')) return 'business';
        if(input.includes('housing')) return 'housing';
        return '';
    }

    window.handleDynamicReply = function(category) {
        if (!currentChatId) createNewChatSession(`Exploring ${category}`);

        if(category === 'Main Menu') {
            translateHTML(`Show me the main categories.`, currentLanguage).then(msg => {
                addMessage(msg, 'user', false, true);
            });
            simulateAIResponse('menu', false);
        } else {
            translateHTML(`Show me ${category} schemes.`, currentLanguage).then(msg => {
                addMessage(msg, 'user', false, true);
            });
            updateSessionTimestamp();
            simulateAIResponse(category.toLowerCase(), true);
        }
        event.target.closest('.quick-replies').style.display = 'none';
    };

    document.getElementById('new-chat-btn').addEventListener('click', startNewChatUI);

    const clearAllBtn = document.getElementById('clear-all-chats-btn');
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', async () => {
            const _ok1 = await showConfirm({ title: "Clear All Chats?", message: "This will permanently delete all your chat history.", confirmText: "Clear All" });
                if (_ok1) {
                saveChatsToStorage([]);
                currentChatId = null;
                chatMessages.innerHTML = '';
                startNewChatUI();
            }
        });
    }

    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
        // Initialize theme
        const savedTheme = localStorage.getItem('govassist_theme') || 'light';
        if (savedTheme === 'dark') {
            document.body.setAttribute('data-theme', 'dark');
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        }

        themeToggleBtn.addEventListener('click', () => {
            if (document.body.getAttribute('data-theme') === 'dark') {
                document.body.removeAttribute('data-theme');
                localStorage.setItem('govassist_theme', 'light');
                themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
            } else {
                document.body.setAttribute('data-theme', 'dark');
                localStorage.setItem('govassist_theme', 'dark');
                themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
            }
        });
    }

    const languageSelector = document.getElementById('language-selector');
    if (languageSelector) {
        languageSelector.addEventListener('change', async (e) => {
            const targetLanguage = e.target.value;
            if (currentLanguage === targetLanguage) return;
            
            const typingDiv = document.createElement('div');
            typingDiv.classList.add('message', 'ai', 'typing-indicator-msg');
            typingDiv.innerHTML = `
                <div class="avatar"><i class="fa-solid fa-robot"></i></div>
                <div class="message-content">
                    <div class="typing-indicator">
                        <div class="dot"></div>
                        <div class="dot"></div>
                        <div class="dot"></div>
                    </div>
                </div>
            `;
            chatMessages.appendChild(typingDiv);
            scrollToBottom();

            try {
                const translatedHtml = await translateHTML(chatMessages.innerHTML, targetLanguage);
                currentLanguage = targetLanguage;
                chatMessages.innerHTML = translatedHtml;
                
                // Remove typing indicator as it was translated too
                const indicators = chatMessages.querySelectorAll('.typing-indicator-msg');
                indicators.forEach(ind => ind.remove());
                
                // Re-save history with translated text
                if (currentChatId) {
                    const chats = getStoredChats();
                    const chat = chats.find(c => c.id === currentChatId);
                    if (chat) {
                        chat.messages = Array.from(chatMessages.querySelectorAll('.message:not(.typing-indicator-msg)')).map(msgDiv => {
                            const isUser = msgDiv.classList.contains('user');
                            const rawHtml = msgDiv.querySelector('.message-content').innerHTML;
                            return { text: rawHtml, sender: isUser ? 'user' : 'ai', rawHtml: true };
                        });
                        saveChatsToStorage(chats);
                    }
                }
            } catch (err) {
                console.error("Language switch error", err);
            }
        });
    }

    // --- History Management ---
    function getStoredChats() {
        if (!currentUser) return [];
        const data = localStorage.getItem(`govassist_chats_${currentUser}`);
        return data ? JSON.parse(data) : [];
    }

    function saveChatsToStorage(chats) {
        if (!currentUser) return;
        localStorage.setItem(`govassist_chats_${currentUser}`, JSON.stringify(chats));
    }

    function createNewChatSession(firstMessage) {
        const title = firstMessage.substring(0, 30) + (firstMessage.length > 30 ? '...' : '');
        currentChatId = Date.now().toString();
        
        const newChat = {
            id: currentChatId,
            title: title,
            messages: []
        };
        
        const chats = getStoredChats();
        chats.unshift(newChat);
        saveChatsToStorage(chats);
        renderSidebarHistory();
    }

    function saveMessageToHistory(chatId, msgObj) {
        const chats = getStoredChats();
        const chat = chats.find(c => c.id === chatId);
        if (chat) {
            chat.messages.push(msgObj);
            saveChatsToStorage(chats);
        }
    }

    function renderSidebarHistory() {
        const chats = getStoredChats();
        historyList.innerHTML = '';
        
        chats.forEach(chat => {
            const li = document.createElement('li');
            li.className = `history-item ${chat.id === currentChatId ? 'active' : ''}`;
            li.style.position = 'relative'; // Required for absolute dropdown positioning
            li.innerHTML = `
                <div class="history-item-content" style="flex: 1; overflow: hidden;">
                    <i class="fa-regular fa-message"></i> 
                    <span class="chat-title-text">${chat.title}</span>
                </div>
                <button class="chat-options-btn" aria-label="Options" title="Options"><i class="fa-solid fa-ellipsis"></i></button>
                <div class="chat-options-dropdown">
                    <button class="chat-option delete-opt" style="color:#ef4444;"><i class="fa-regular fa-trash-can"></i> Delete</button>
                </div>
            `;
            
            // Load chat on click (not when clicking options)
            li.addEventListener('click', (e) => {
                if (!e.target.closest('.chat-options-btn') && !e.target.closest('.chat-options-dropdown')) {
                    loadSpecificChat(chat.id);
                }
            });
            
            const optionsBtn = li.querySelector('.chat-options-btn');
            const dropdown = li.querySelector('.chat-options-dropdown');
            
            optionsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.chat-options-dropdown.show').forEach(d => {
                    if (d !== dropdown) d.classList.remove('show');
                });
                dropdown.classList.toggle('show');
            });

            // Delete logic
            const deleteBtn = li.querySelector('.delete-opt');
            deleteBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                dropdown.classList.remove('show');
                const _ok2 = await showConfirm({ title: "Delete chat?", message: `This will delete <strong>${chat.title}</strong>.`, confirmText: "Delete" });
                if (_ok2) {
                    let updatedChats = getStoredChats().filter(c => c.id !== chat.id);
                    saveChatsToStorage(updatedChats);
                    
                    if (currentChatId === chat.id) {
                        currentChatId = null;
                        chatMessages.innerHTML = '';
                        if (updatedChats.length > 0) {
                            loadSpecificChat(updatedChats[0].id);
                        } else {
                            startNewChatUI();
                        }
                    } else {
                        renderSidebarHistory();
                    }
                }
            });

            historyList.appendChild(li);
        });
        
        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.chat-options-dropdown') && !e.target.closest('.chat-options-btn')) {
                document.querySelectorAll('.chat-options-dropdown.show').forEach(d => d.classList.remove('show'));
            }
        });
    }

    function loadSpecificChat(chatId) {
        const chats = getStoredChats();
        const chat = chats.find(c => c.id === chatId);
        if (!chat) return;

        currentChatId = chatId;
        chatMessages.innerHTML = '';
        
        // Render saved messages
        chat.messages.forEach(msg => {
            addMessage(msg.text, msg.sender, msg.rawHtml, false);
        });
        
        renderSidebarHistory(); // update active state
        setupQuickReplies(); // re-bind any quick reply buttons rendered from history
    }

    function startNewChatUI() {
        currentChatId = null;
        chatMessages.innerHTML = '';
        currentContextCategory = null; // Reset context
        
        if (languageSelector && languageSelector.value) {
            currentLanguage = languageSelector.value;
        } else {
            currentLanguage = 'English';
        }

        const welcomeScreenHtml = `
            <div class="welcome-screen">
                <div class="welcome-icon">🏛️</div>
                <h2 class="welcome-title">Welcome to GovAssist AI</h2>
                <p class="welcome-subtitle">Your smart guide to Indian government schemes</p>
                <div class="quick-replies" style="justify-content: center; margin-top: 30px;">
                    <button class="reply-btn" data-category="Education">Education</button>
                    <button class="reply-btn" data-category="Healthcare">Healthcare</button>
                    <button class="reply-btn" data-category="Agriculture">Agriculture</button>
                    <button class="reply-btn" data-category="Business">Business</button>
                    <button class="reply-btn" data-category="Housing">Housing</button>
                </div>
            </div>
        `;

        // We translate the welcome texts explicitly
        translateHTML('Welcome to GovAssist AI', currentLanguage).then(translatedTitle => {
            translateHTML('Your smart guide to Indian government schemes', currentLanguage).then(translatedSubtitle => {
                chatMessages.innerHTML = `
                    <div class="welcome-screen">
                        <div class="welcome-icon">🏛️</div>
                        <h2 class="welcome-title">${translatedTitle}</h2>
                        <p class="welcome-subtitle">${translatedSubtitle}</p>
                        <div class="quick-replies" style="justify-content: center; margin-top: 30px;">
                            <button class="reply-btn" data-category="Education">Education</button>
                            <button class="reply-btn" data-category="Healthcare">Healthcare</button>
                            <button class="reply-btn" data-category="Agriculture">Agriculture</button>
                            <button class="reply-btn" data-category="Business">Business</button>
                            <button class="reply-btn" data-category="Housing">Housing</button>
                        </div>
                    </div>
                `;
                setupQuickReplies();
                renderSidebarHistory();
            });
        });
    }

    // --- Authentication Logic ---
    const authOverlay = document.getElementById('auth-overlay');
    const tabLogin = document.getElementById('tab-login');
    const tabSignup = document.getElementById('tab-signup');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const userProfile = document.getElementById('user-profile');
    const displayName = document.getElementById('display-name');
    const logoutBtn = document.getElementById('logout-btn');

    // Profile Modal Elements
    const profileOverlay = document.getElementById('profile-overlay');
    const closeProfileBtn = document.getElementById('close-profile-btn');
    const saveProfileBtn = document.getElementById('save-profile-btn');
    const editProfileName = document.getElementById('edit-profile-name');
    const profileAvatarContainer = document.getElementById('profile-avatar-container');
    const avatarUpload = document.getElementById('avatar-upload');
    const modalAvatarPreview = document.getElementById('modal-avatar-preview');
    const modalAvatarPlaceholder = document.getElementById('modal-avatar-placeholder');
    const randomAvatarBtn = document.getElementById('random-avatar-btn');
    const sidebarAvatar = document.getElementById('sidebar-avatar');

    let tempAvatarUrl = '';

    tabLogin.addEventListener('click', () => {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
    });

    tabSignup.addEventListener('click', () => {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const name = email.split('@')[0];
        
        let adminStatus = false;
        if (email.toLowerCase() === 'admin1@gmail.com' && password === '123') {
            adminStatus = true;
        }
        
        authenticateUser(name, false, null, adminStatus);
    });

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        authenticateUser(name, false, null, false);
    });

    function authenticateUser(name, isRestore = false, restoreChatId = null, adminStatus = false) {
        currentUser = name;
        isAdmin = adminStatus;
        
        // Hide/Show Admin button based on role
        const adminBtn = document.getElementById('admin-btn');
        if (adminBtn) {
            adminBtn.style.display = isAdmin ? 'inline-block' : 'none';
        }
        
        authOverlay.classList.add('hidden');
        userProfile.classList.remove('hidden');
        
        // Show sidebar features and bookmarks panel
        const sidebarFeatureBtns = document.getElementById('sidebar-feature-btns');
        if (sidebarFeatureBtns) sidebarFeatureBtns.classList.remove('hidden');
        const bookmarksPanel = document.getElementById('bookmarks-panel');
        if (bookmarksPanel) {
            bookmarksPanel.classList.remove('hidden');
            bookmarksPanel.style.display = 'block';
        }
        // Refresh bookmarks panel with saved data
        if (window.refreshBookmarksPanel) {
            setTimeout(() => window.refreshBookmarksPanel(), 100);
        }
        
        // Load custom profile data if available
        const savedProfile = localStorage.getItem(`govassist_profile_${currentUser}`);
        if (savedProfile) {
            const profileData = JSON.parse(savedProfile);
            displayName.textContent = capitalize(profileData.displayName || name);
            if (profileData.avatarUrl) {
                sidebarAvatar.innerHTML = `<img src="${profileData.avatarUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
            } else {
                sidebarAvatar.innerHTML = '<i class="fa-solid fa-user"></i>';
            }
        } else {
            displayName.textContent = capitalize(name);
            sidebarAvatar.innerHTML = '<i class="fa-solid fa-user"></i>';
        }
        
        updateSessionTimestamp();

        // Reset forms
        loginForm.reset();
        signupForm.reset();

        // Load user's history
        const chats = getStoredChats();

        if (isRestore && restoreChatId) {
            const chatToRestore = chats.find(c => c.id === restoreChatId);
            if (chatToRestore) {
                loadSpecificChat(restoreChatId);
                return;
            }
        }

        if (chats.length > 0) {
            // Load the most recent chat
            loadSpecificChat(chats[0].id);
        } else {
            // New user, show welcome
            startNewChatUI();
        }
    }

    // --- Profile Card Click: opens the unified Profile + Features modal ---
    userProfile.addEventListener('click', () => {
        const overlay = document.getElementById('profile-builder-overlay');
        if (!overlay) return;
        overlay.style.display = 'flex';

        // Load saved profile from storage (unified key used by saveUserProfile)
        let savedProfile = null;
        try {
            savedProfile = JSON.parse(localStorage.getItem('govassist_profile')) || null;
        } catch(e) {}

        // Sync name in modal header
        const modalName = document.getElementById('modal-display-name');
        if (modalName) modalName.textContent = savedProfile?.name || displayName.textContent;

        // Restore avatar — prefer saved avatarUrl, fallback to sidebar img
        const modalAv = document.getElementById('modal-avatar');
        if (modalAv) {
            const savedUrl = savedProfile?.avatarUrl || '';
            const sidebarImg = sidebarAvatar.querySelector('img');
            const urlToShow = savedUrl || (sidebarImg ? sidebarImg.src : '');
            pendingAvatarUrl = urlToShow;  // reset so Save keeps it unless changed
            if (urlToShow) {
                modalAv.innerHTML = `<img src="${urlToShow}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
                modalAv.style.background = 'transparent';
            } else {
                modalAv.innerHTML = '<i class="fa-solid fa-user"></i>';
                modalAv.style.background = 'var(--accent-orange)';
            }
        }

        // Pre-fill the eligibility profile form
        if (savedProfile) {
            const nameEl = document.getElementById('pb-name');
            const ageEl  = document.getElementById('pb-age');
            const genderEl = document.getElementById('pb-gender');
            const stateEl = document.getElementById('pb-state');
            const incomeEl = document.getElementById('pb-income');
            const occEl = document.getElementById('pb-occupation');
            const catEl = document.getElementById('pb-category');
            const eduEl = document.getElementById('pb-education');
            if (nameEl && savedProfile.name) nameEl.value = savedProfile.name;
            if (ageEl && savedProfile.age) ageEl.value = savedProfile.age;
            if (genderEl && savedProfile.gender) genderEl.value = savedProfile.gender;
            if (stateEl && savedProfile.state) stateEl.value = savedProfile.state;
            if (incomeEl && savedProfile.income) incomeEl.value = savedProfile.income;
            if (occEl && savedProfile.occupation) occEl.value = savedProfile.occupation;
            if (catEl && savedProfile.category) catEl.value = savedProfile.category;
            if (eduEl && savedProfile.education) eduEl.value = savedProfile.education;
        }
    });


    closeProfileBtn.addEventListener('click', () => {
        profileOverlay.style.opacity = '0';
        profileOverlay.style.pointerEvents = 'none';
    });

    profileAvatarContainer.addEventListener('click', () => {
        avatarUpload.click();
    });

    avatarUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                tempAvatarUrl = e.target.result;
                modalAvatarPreview.src = tempAvatarUrl;
                modalAvatarPreview.style.display = 'block';
                modalAvatarPlaceholder.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    randomAvatarBtn.addEventListener('click', () => {
        // Generate a random avatar using dicebear api
        const seed = Math.random().toString(36).substring(7);
        tempAvatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
        modalAvatarPreview.src = tempAvatarUrl;
        modalAvatarPreview.style.display = 'block';
        modalAvatarPlaceholder.style.display = 'none';
    });

    saveProfileBtn.addEventListener('click', () => {
        const newName = editProfileName.value.trim() || currentUser;
        
        // Save to localStorage
        const profileData = {
            displayName: newName,
            avatarUrl: tempAvatarUrl
        };
        localStorage.setItem(`govassist_profile_${currentUser}`, JSON.stringify(profileData));
        
        // Update Sidebar UI
        displayName.textContent = capitalize(newName);
        if (tempAvatarUrl) {
            sidebarAvatar.innerHTML = `<img src="${tempAvatarUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
        } else {
            sidebarAvatar.innerHTML = '<i class="fa-solid fa-user"></i>';
        }
        
        profileOverlay.style.opacity = '0';
        profileOverlay.style.pointerEvents = 'none';
    });

    logoutBtn.addEventListener('click', () => {
        currentUser = null;
        isAdmin = false;
        currentChatId = null;
        localStorage.removeItem('govassist_active_user');
        chatMessages.innerHTML = '';
        historyList.innerHTML = '';
        profileOverlay.style.opacity = '0';
        profileOverlay.style.pointerEvents = 'none';
        authOverlay.classList.remove('hidden');
        userProfile.classList.add('hidden');
    });

    function capitalize(str) {
        if(!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function updateSessionTimestamp() {
        if (currentUser) {
            localStorage.setItem('govassist_active_user', JSON.stringify({ 
                name: currentUser, 
                timestamp: Date.now(), 
                lastChatId: currentChatId,
                isAdmin: isAdmin 
            }));
        }
    }

    // --- Admin Dashboard Logic ---
    const adminBtn = document.getElementById('admin-btn');
    const adminOverlay = document.getElementById('admin-overlay');
    const closeAdminBtn = document.getElementById('close-admin-btn');
    const addNewSchemeBtn = document.getElementById('add-new-scheme-btn');
    const adminSchemeFormContainer = document.getElementById('admin-scheme-form-container');
    const saveSchemeBtn = document.getElementById('save-scheme-btn');
    const cancelSchemeBtn = document.getElementById('cancel-scheme-btn');
    const adminTableBody = document.getElementById('admin-table-body');
    const adminSearchInput = document.getElementById('admin-search-input');

    if (adminSearchInput) {
        adminSearchInput.addEventListener('input', (e) => {
            renderAdminTable(e.target.value);
        });
    }

    if (adminBtn) {
        adminBtn.addEventListener('click', () => {
            if (!isAdmin) {
                showToast("Access denied: Admin privileges required.", "error");
                return;
            }
            adminOverlay.style.opacity = '1';
            adminOverlay.style.pointerEvents = 'auto';
            adminOverlay.classList.remove('hidden');
            if (adminSearchInput) adminSearchInput.value = '';
            renderAdminTable();
        });
    }

    if (closeAdminBtn) {
        closeAdminBtn.addEventListener('click', () => {
            adminOverlay.style.opacity = '0';
            adminOverlay.style.pointerEvents = 'none';
        });
    }

    if (addNewSchemeBtn) {
        addNewSchemeBtn.addEventListener('click', () => {
            adminSchemeFormContainer.classList.remove('hidden');
            document.getElementById('admin-form-title').innerText = 'Add New Scheme';
            document.getElementById('admin-scheme-id').value = '';
            document.getElementById('admin-scheme-name').value = '';
            document.getElementById('admin-scheme-category').value = '';
            document.getElementById('admin-scheme-state').value = '';
            document.getElementById('admin-scheme-desc').value = '';
            document.getElementById('admin-scheme-eligibility').value = '';
            document.getElementById('admin-scheme-process').value = '';
        });
    }

    if (cancelSchemeBtn) {
        cancelSchemeBtn.addEventListener('click', () => {
            adminSchemeFormContainer.classList.add('hidden');
        });
    }

    function renderAdminTable(searchQuery = '') {
        if (!adminTableBody) return;
        adminTableBody.innerHTML = '';
        
        let allSchemes = [];
        for (let cat in schemeDatabase) {
            schemeDatabase[cat].forEach(s => {
                allSchemes.push({ ...s, _category: cat });
            });
        }
        
        if (searchQuery) {
            const lowerQuery = searchQuery.toLowerCase();
            allSchemes = allSchemes.filter(sc => 
                sc.name.toLowerCase().includes(lowerQuery) || 
                sc._category.toLowerCase().includes(lowerQuery)
            );
        }
        
        // Render
        allSchemes.forEach(sc => {
            const tr = document.createElement('tr');
            tr.style.borderBottom = '1px solid var(--border-color)';
            tr.innerHTML = `
                <td style="padding: 12px 10px; color: var(--text-primary);">${sc.name}</td>
                <td style="padding: 12px 10px; color: var(--text-secondary); text-transform: capitalize;">${sc._category}</td>
                <td style="padding: 12px 10px; text-align: right;">
                    <button class="edit-btn" style="background: transparent; border: none; color: var(--accent-orange); cursor: pointer; margin-right: 15px;" title="Edit Scheme"><i class="fa-solid fa-pen"></i></button>
                    <button class="delete-btn" style="background: transparent; border: none; color: #ef4444; cursor: pointer;" title="Delete Scheme"><i class="fa-solid fa-trash"></i></button>
                </td>
            `;
            
            // Edit
            tr.querySelector('.edit-btn').addEventListener('click', () => {
                adminSchemeFormContainer.classList.remove('hidden');
                document.getElementById('admin-form-title').innerText = 'Edit Scheme';
                document.getElementById('admin-scheme-id').value = sc.name; 
                document.getElementById('admin-scheme-name').value = sc.name || '';
                document.getElementById('admin-scheme-category').value = sc._category || '';
                document.getElementById('admin-scheme-state').value = sc.state || '';
                document.getElementById('admin-scheme-desc').value = sc.desc || '';
                document.getElementById('admin-scheme-eligibility').value = sc.eligibility || '';
                document.getElementById('admin-scheme-process').value = sc.process || sc.application_process || sc.applicationProcess || '';
            });
            
            // Delete
            tr.querySelector('.delete-btn').addEventListener('click', async () => {
                const _ok3 = await showConfirm({ title: "Delete Scheme?", message: `This will remove <strong>${sc.name}</strong> from the database.`, confirmText: "Delete" });
                if (_ok3) {
                    if (schemeDatabase[sc._category]) {
                        schemeDatabase[sc._category] = schemeDatabase[sc._category].filter(item => item.name !== sc.name);
                    }
                    saveCustomSchemes();
                    renderAdminTable();
                }
            });
            
            adminTableBody.appendChild(tr);
        });
    }

    if (saveSchemeBtn) {
        saveSchemeBtn.addEventListener('click', () => {
            const originalName = document.getElementById('admin-scheme-id').value;
            const newName = document.getElementById('admin-scheme-name').value.trim();
            const category = document.getElementById('admin-scheme-category').value.trim().toLowerCase() || 'other';
            
            if (!newName) {
                showToast("Scheme name is required.", "error");
                return;
            }
            
            // Remove old entry if editing
            if (originalName) {
                for (let cat in schemeDatabase) {
                    schemeDatabase[cat] = schemeDatabase[cat].filter(item => item.name !== originalName);
                }
            }
            
            const newScheme = {
                name: newName,
                desc: document.getElementById('admin-scheme-desc').value.trim(),
                eligibility: document.getElementById('admin-scheme-eligibility').value.trim(),
                state: document.getElementById('admin-scheme-state').value.trim(),
                process: document.getElementById('admin-scheme-process').value.trim()
            };
            
            if (!schemeDatabase[category]) {
                schemeDatabase[category] = [];
            }
            schemeDatabase[category].push(newScheme);
            
            saveCustomSchemes();
            adminSchemeFormContainer.classList.add('hidden');
            renderAdminTable();
        });
    }

    function saveCustomSchemes() {
        let customSchemes = [];
        for (let cat in schemeDatabase) {
            schemeDatabase[cat].forEach(s => {
                customSchemes.push({...s, _category: cat});
            });
        }
        localStorage.setItem('govassist_custom_schemes', JSON.stringify(customSchemes));
    }

    // Check for active session on load
    const activeSession = localStorage.getItem('govassist_active_user');
    if (activeSession) {
        try {
            const sessionData = JSON.parse(activeSession);
            // 3600000 ms = 1 hour
            if (Date.now() - sessionData.timestamp < 3600000) {
                // Valid session! Log them in automatically and restore their active chat
                authenticateUser(sessionData.name, true, sessionData.lastChatId, sessionData.isAdmin || false);
            } else {
                // Session expired
                localStorage.removeItem('govassist_active_user');
            }
        } catch (e) {
            console.error("Session parse error", e);
        }
    }

    // --- Multi-Step Flow Functions ---
    window.selectSpecificScheme = function(schemeName) {
        addMessage(`I want to know about ${schemeName}`, 'user', false, true);
        
        let typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'ai', 'typing-indicator-msg');
        typingDiv.innerHTML = `<div class="avatar"><i class="fa-solid fa-robot"></i></div><div class="message-content"><div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
        document.getElementById('chat-messages').appendChild(typingDiv);
        document.getElementById('chat-messages').scrollTop = document.getElementById('chat-messages').scrollHeight;

        let selectedScheme = null;
        for (let cat in schemeDatabase) {
            let found = schemeDatabase[cat].find(s => s.name === schemeName);
            if (found) { selectedScheme = {...found, _category: cat}; break; }
        }
        currentContextScheme = selectedScheme;
        if (selectedScheme) currentContextCategory = selectedScheme._category;

        setTimeout(async () => {
            typingDiv.remove();
            if (!selectedScheme) return;
            
            let safeName = selectedScheme.name.replace(/'/g, "\\'");
            let responseHtml = `
                <div class="scheme-card">
                    <h3 style="margin-top:0;">${selectedScheme.name}</h3>
                    <p><strong>Description:</strong> ${selectedScheme.desc}</p>
                    <div style="display:flex; gap:10px; margin-top:15px; flex-wrap:wrap;">
                        <button onclick="window.generateChecklistPDF('${safeName}')" class="auth-btn" style="width:auto; margin:0; padding:6px 12px; font-size:13px; display:flex; align-items:center; gap:6px;"><i class="fa-solid fa-file-pdf"></i> Download Checklist</button>
                        <button onclick="window.openLocator()" class="auth-btn" style="width:auto; margin:0; padding:6px 12px; font-size:13px; background:transparent; border:1px solid var(--border-color); color:var(--text-primary); display:flex; align-items:center; gap:6px;"><i class="fa-solid fa-location-dot" style="color:var(--accent-orange);"></i> Help Near Me</button>
                    </div>
                </div>
                <p>Would you like to check if you are eligible for this scheme?</p>
                <div class="quick-replies">
                    <button class="reply-btn" onclick="window.startEligibilityCheck()">Yes, check eligibility</button>
                    <button class="reply-btn" data-category="Main Menu">No, explore others</button>
                </div>
            `;
            let translated = await translateHTML(responseHtml, currentLanguage);
            addMessage(translated, 'ai', true, true);
        }, 800);
    };

    window.startEligibilityCheck = function() {
        addMessage(`Yes, check eligibility`, 'user', false, true);
        
        let typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'ai', 'typing-indicator-msg');
        typingDiv.innerHTML = `<div class="avatar"><i class="fa-solid fa-robot"></i></div><div class="message-content"><div class="typing-indicator"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
        document.getElementById('chat-messages').appendChild(typingDiv);
        document.getElementById('chat-messages').scrollTop = document.getElementById('chat-messages').scrollHeight;

        setTimeout(async () => {
            typingDiv.remove();
            if (!currentContextScheme) return;

            const p = getUserProfile();

            // If profile already saved, auto-run eligibility immediately — no form needed
            if (p && p.gender && p.age) {
                const scheme = currentContextScheme;
                const eligText = (scheme.eligibility || '').toLowerCase();
                const details = `[Gender: ${p.gender}, Age: ${p.age}, Category: ${p.category || 'General'}, Income: ₹${p.income || 'N/A'}, Occupation: ${p.occupation || 'N/A'}]`;

                addMessage(`Checking eligibility... ${details}`, 'user', false, true);

                // Run eligibility evaluation directly
                let eligible = true;
                const reasons = [];

                // Age check
                const ageMatch = eligText.match(/(\d+)\s*(to|-)\s*(\d+)\s*years?/i);
                if (ageMatch && p.age) {
                    const minAge = parseInt(ageMatch[1]);
                    const maxAge = parseInt(ageMatch[3]);
                    const userAge = parseInt(p.age);
                    if (userAge < minAge || userAge > maxAge) {
                        eligible = false;
                        reasons.push(`Age requirement: ${minAge}–${maxAge} years (yours: ${userAge})`);
                    }
                }

                // Gender check
                if (eligText.includes('female') && !eligText.includes('male or female') && p.gender === 'Male') {
                    eligible = false;
                    reasons.push('This scheme is for female applicants only.');
                }
                if (eligText.includes('male') && !eligText.includes('female') && p.gender === 'Female') {
                    eligible = false;
                    reasons.push('This scheme is for male applicants only.');
                }

                // Category check
                const catMap = { 'SC': 'sc', 'ST': 'st', 'OBC': 'obc', 'EWS': 'ews' };
                const userCat = p.category || 'General';
                const reservedCats = Object.keys(catMap).filter(k => eligText.includes(catMap[k]));
                if (reservedCats.length > 0 && !reservedCats.includes(userCat) && userCat !== 'General') {
                    // Not blocking — general eligibility text usually lists who CAN apply
                }

                let resultHtml = `<h3>Eligibility Verdict for ${scheme.name}</h3>`;
                resultHtml += `<p style="font-size:13px;color:var(--accent-orange);margin-bottom:12px;"><i class="fa-solid fa-bolt"></i> Auto-checked using your saved profile (${p.name || currentUser}).</p>`;

                if (eligible) {
                    resultHtml += `<div style="padding:12px;background:rgba(34,197,94,0.1);border-left:4px solid #22c55e;border-radius:8px;margin-bottom:16px;">
                        <p style="color:#16a34a;font-weight:600;margin:0;"><i class="fa-solid fa-circle-check"></i> Great news! You appear to be eligible based on the details provided.</p>
                    </div>`;

                    // Fetch Gemini-powered application guide
                    const guideHtml = await fetchApplicationGuide(scheme.name);
                    resultHtml += guideHtml;

                    resultHtml += `
                        <div style="margin-top:16px;">
                            <button onclick="window.generateChecklistPDF('${scheme.name.replace(/'/g, "\\'")}')"
                                class="auth-btn" style="width:auto;margin:0;padding:8px 16px;font-size:13px;display:inline-flex;align-items:center;gap:6px;">
                                <i class="fa-solid fa-file-pdf"></i> Download Checklist PDF
                            </button>
                        </div>`;
                } else {
                    resultHtml += `<div style="padding:12px;background:rgba(239,68,68,0.1);border-left:4px solid #ef4444;border-radius:8px;margin-bottom:16px;">
                        <p style="color:#dc2626;font-weight:600;margin:0;"><i class="fa-solid fa-circle-xmark"></i> You may not meet all eligibility criteria.</p>
                    </div>`;
                    resultHtml += `<ul>${reasons.map(r => `<li>${r}</li>`).join('')}</ul>`;
                    resultHtml += `<p style="margin-top:12px;color:var(--text-secondary);">Would you like to explore other similar schemes you may qualify for?</p>`;
                }

                let translated = await translateHTML(resultHtml, currentLanguage);
                addMessage(translated, 'ai', true, true);
                return;
            }

            // No profile — show the form
            let responseHtml = `<h3>Eligibility Check for ${currentContextScheme.name}</h3>`;
            responseHtml += `<p>Please provide the following details so I can verify your eligibility:</p>`;
            
            const formId = 'elig-form-' + Date.now();
            responseHtml += `
                <div class="scheme-card" id="${formId}" style="border-left: 4px solid var(--accent-orange);">
                    <div class="form-group" style="text-align: left; margin-bottom: 12px;">
                        <label style="font-size: 13px; color: var(--text-secondary);">Gender</label>
                        <select class="elig-gender" style="width: 100%; padding: 10px; border-radius: 6px; border: 1px solid var(--border-color); background: transparent; color: var(--text-primary); outline: none;">
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    <div class="form-group" style="text-align: left; margin-bottom: 12px;">
                        <label style="font-size: 13px; color: var(--text-secondary);">Age</label>
                        <input type="number" class="elig-age" value="" placeholder="e.g. 25" style="width: 100%; box-sizing: border-box; padding: 10px; border: 1px solid var(--border-color); border-radius: 6px; background: transparent; color: var(--text-primary); outline: none;">
                    </div>
                    <div class="form-group" style="text-align: left; margin-bottom: 12px;">
                        <label style="font-size: 13px; color: var(--text-secondary);">Category (Caste)</label>
                        <select class="elig-category" style="width: 100%; padding: 10px; border-radius: 6px; border: 1px solid var(--border-color); background: transparent; color: var(--text-primary); outline: none;">
                            <option value="General">General</option>
                            <option value="OBC">OBC</option>
                            <option value="SC">SC</option>
                            <option value="ST">ST</option>
                            <option value="EWS">EWS</option>
                        </select>
                    </div>
                    <div class="form-group" style="text-align: left; margin-bottom: 12px;">
                        <label style="font-size: 13px; color: var(--text-secondary);">Annual Income (₹)</label>
                        <input type="number" class="elig-income" value="" placeholder="e.g. 150000" style="width: 100%; box-sizing: border-box; padding: 10px; border: 1px solid var(--border-color); border-radius: 6px; background: transparent; color: var(--text-primary); outline: none;">
                    </div>
                    <div class="form-group" style="text-align: left; margin-bottom: 15px;">
                        <label style="font-size: 13px; color: var(--text-secondary);">Occupation / Profession</label>
                        <input type="text" class="elig-occupation" value="" placeholder="e.g. Farmer, Student, Unemployed" style="width: 100%; box-sizing: border-box; padding: 10px; border: 1px solid var(--border-color); border-radius: 6px; background: transparent; color: var(--text-primary); outline: none;">
                    </div>
                    <button class="auth-btn" style="width: 100%; padding: 10px;" onclick="window.evaluateEligibility('${formId}')">Verify Eligibility</button>
                </div>
            `;
            let translated = await translateHTML(responseHtml, currentLanguage);
            addMessage(translated, 'ai', true, true);
        }, 600);
    };

    // --- Global Eligibility Evaluation Function ---
    window.evaluateEligibility = function(formId) {
        const container = document.getElementById(formId);
        if (!container) return;
        
        const gender = container.querySelector('.elig-gender').value;
        const age = container.querySelector('.elig-age').value.trim();
        const category = container.querySelector('.elig-category').value;
        const income = container.querySelector('.elig-income').value.trim();
        const occupation = container.querySelector('.elig-occupation').value.trim();
        
        if (!age || !income || !occupation) {
            showToast("Please fill out Age, Income, and Occupation to check eligibility.", "error");
            return;
        }

        let ageNum = parseInt(age);
        let incomeNum = parseInt(income);

        if (isNaN(ageNum) || ageNum <= 0 || ageNum > 120) {
            showToast("Please enter a valid age (1-120).", "error");
            return;
        }

        if (isNaN(incomeNum) || incomeNum < 0) {
            showToast("Please enter a valid annual income.", "error");
            return;
        }

        if (occupation.length < 3 || !/^[a-zA-Z\s]+$/.test(occupation)) {
            showToast("Please enter a valid occupation (letters only, min 3 chars).", "error");
            return;
        }
        
        // Disable button to prevent double submit
        const btn = container.querySelector('button');
        btn.disabled = true;
        btn.style.opacity = '0.5';
        btn.innerText = "Verified ✅";
        
        // Create user message summary
        const summary = `Checking eligibility... [Gender: ${gender}, Age: ${age}, Category: ${category}, Income: ₹${income}, Occupation: ${occupation}]`;
        addMessage(summary, 'user', false, true);
        
        // Simulate thinking
        const typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'ai', 'typing-indicator-msg');
        typingDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="message-content">
                <div class="typing-indicator">
                    <div class="dot"></div>
                    <div class="dot"></div>
                    <div class="dot"></div>
                </div>
            </div>
        `;
        document.getElementById('chat-messages').appendChild(typingDiv);
        document.getElementById('chat-messages').scrollTop = document.getElementById('chat-messages').scrollHeight;
        
        // AI Response
        setTimeout(async () => {
            let scheme = currentContextScheme;
            if (!scheme) {
                typingDiv.remove();
                return;
            }
            
            let responseHtml = `<h3>Eligibility Verdict for ${scheme.name}</h3>`;
            
            let eligTextLower = (scheme.eligibility || '').toLowerCase();
            let issues = [];
            
            // Age Parsing
            let ageRangeMatch = eligTextLower.match(/(?:between|from)?\s*(\d{1,2})\s*(?:to|and|-)\s*(\d{1,2})\s*years?/);
            if (ageRangeMatch) {
                let minAge = parseInt(ageRangeMatch[1]);
                let maxAge = parseInt(ageRangeMatch[2]);
                if (ageNum < minAge || ageNum > maxAge) {
                    issues.push(`This scheme requires age to be between ${minAge} and ${maxAge} years. You entered ${ageNum}.`);
                }
            } else {
                let minAgeMatch = eligTextLower.match(/(?:above|minimum|at least|older than|more than)\s*(\d{1,2})\s*years?/);
                if (minAgeMatch) {
                    let minAge = parseInt(minAgeMatch[1]);
                    if (ageNum < minAge) {
                        issues.push(`This scheme requires age to be at least ${minAge} years. You entered ${ageNum}.`);
                    }
                }
                let maxAgeMatch = eligTextLower.match(/(?:below|maximum|up to|less than)\s*(\d{1,2})\s*years?/);
                if (maxAgeMatch) {
                    let maxAge = parseInt(maxAgeMatch[1]);
                    if (ageNum > maxAge) {
                        issues.push(`This scheme requires age to be at most ${maxAge} years. You entered ${ageNum}.`);
                    }
                }
            }

            // Income Parsing
            let incomeMatch = eligTextLower.match(/(?:income|family income) (?:should not exceed|not exceeding|less than|up to|below) (?:rs\.?|inr|₹)?\s*([\d,]+(?:lakh|l)?)/);
            if (!incomeMatch) {
                incomeMatch = eligTextLower.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:lakh|l)?)\s*(?:or less|maximum|limit)/);
            }
            if (incomeMatch) {
                let limitStr = incomeMatch[1].replace(/,/g, '').trim();
                let limitNum = 0;
                if (limitStr.includes('lakh') || limitStr.includes('l')) {
                    limitNum = parseFloat(limitStr) * 100000;
                } else {
                    limitNum = parseInt(limitStr);
                }
                if (limitNum > 0 && incomeNum > limitNum) {
                    issues.push(`Your income (₹${incomeNum}) exceeds the maximum limit (₹${limitNum}) for this scheme.`);
                }
            }

            // Target Group Parsing
            if (eligTextLower.includes('sc/st') || (eligTextLower.includes(' sc ') && eligTextLower.includes(' st '))) {
                if (category !== 'SC' && category !== 'ST') issues.push("This scheme is primarily for SC/ST categories.");
            } else if (eligTextLower.includes(' obc ')) {
                if (category !== 'OBC') issues.push("This scheme is targeted towards OBC category.");
            }

            // Basic heuristics
            let occLower = occupation.toLowerCase();
            if (eligTextLower.includes('farmer') && !occLower.includes('farm') && !occLower.includes('agri')) {
                issues.push("This scheme is primarily designed for farmers.");
            }
            if ((eligTextLower.includes('student') || eligTextLower.includes('scholarship') || eligTextLower.includes('school')) && !occLower.includes('student') && !occLower.includes('study')) {
                issues.push("This scheme is primarily designed for students.");
            }
            if (eligTextLower.includes('women') || eligTextLower.includes('female') || eligTextLower.includes('girl')) {
                if (gender !== 'Female') issues.push("This scheme is exclusively for women/girls.");
            }
            if (eligTextLower.includes('bpl') || eligTextLower.includes('below poverty')) {
                if (incomeNum > 150000) issues.push("Your income may exceed the Below Poverty Line (BPL) threshold typically required for this scheme.");
            }
            
            if (issues.length > 0) {
                responseHtml += `<div style="background: rgba(239, 68, 68, 0.1); border-left: 4px solid #ef4444; padding: 12px; margin-bottom: 15px; border-radius: 0 8px 8px 0;">
                    <p style="color: #ef4444; margin:0; font-weight: 600;">You might not be fully eligible for ${scheme.name}.</p>
                    <ul style="margin-top: 8px; margin-bottom: 0; padding-left: 20px; font-size: 14px; color: var(--text-primary);">`;
                issues.forEach(i => responseHtml += `<li>${i}</li>`);
                responseHtml += `</ul></div>`;
                
                responseHtml += `<p>Don't worry! Here are some similar schemes in the <strong>${capitalize(scheme._category)}</strong> category that you might be interested in:</p>`;
                
                let similarSchemes = schemeDatabase[scheme._category] || [];
                similarSchemes = similarSchemes.filter(s => s.name !== scheme.name).sort(() => 0.5 - Math.random()).slice(0, 3);
                
                similarSchemes.forEach(s => {
                    let safeName = s.name.replace(/'/g, "\\'");
                    let shortDesc = (s.desc || '').substring(0, 100) + '...';
                    responseHtml += `
                        <div class="scheme-card" style="cursor: pointer; transition: border-color 0.2s;" onmouseover="this.style.borderColor='var(--accent-orange)'" onmouseout="this.style.borderColor='var(--border-color)'" onclick="window.selectSpecificScheme('${safeName}')">
                            <h4 style="margin-top: 0;">${s.name}</h4>
                            <p style="margin-bottom: 0; color: var(--text-secondary);">${shortDesc}</p>
                        </div>
                    `;
                });
                
            } else {
                responseHtml += `<div style="background: rgba(34, 197, 94, 0.1); border-left: 4px solid #22c55e; padding: 12px; margin-bottom: 15px; border-radius: 0 8px 8px 0;">
                    <p style="color: #22c55e; margin:0; font-weight: 600;"><i class="fa-solid fa-circle-check"></i> Great news! You appear to be eligible based on the details provided.</p>
                </div>`;

                // Fetch Gemini-powered step-by-step guide + required documents
                const guideHtml = await fetchApplicationGuide(scheme.name);
                responseHtml += guideHtml;

                responseHtml += `
                    <div style="margin-top:16px;">
                        <button onclick="window.generateChecklistPDF('${scheme.name.replace(/'/g, "\\'")}')"
                            class="auth-btn" style="width:auto;margin:0;padding:8px 16px;font-size:13px;display:inline-flex;align-items:center;gap:6px;">
                            <i class="fa-solid fa-file-pdf"></i> Download Checklist PDF
                        </button>
                    </div>`;
            }
            
            typingDiv.remove();
            let translated = await translateHTML(responseHtml, currentLanguage);
            addMessage(translated, 'ai', true, true);
            
        }, 1500);
    };

    // ===== NOVEL FEATURES IMPLEMENTATION =====

    // Helper: Get user profile
    function getUserProfile() {
        try {
            return JSON.parse(localStorage.getItem('govassist_profile')) || null;
        } catch(e) { return null; }
    }

    // --- Feature 1: Smart Profile Builder ---
    const profileBuilderBtn = document.getElementById('profile-builder-btn');
    if(profileBuilderBtn) {
        profileBuilderBtn.addEventListener('click', () => {
            const p = getUserProfile();
            if(p) {
                document.getElementById('pb-name').value = p.name || '';
                document.getElementById('pb-age').value = p.age || '';
                document.getElementById('pb-gender').value = p.gender || 'Male';
                document.getElementById('pb-state').value = p.state || 'Maharashtra';
                document.getElementById('pb-income').value = p.income || '';
                document.getElementById('pb-occupation').value = p.occupation || '';
                document.getElementById('pb-category').value = p.category || 'General';
                document.getElementById('pb-education').value = p.education || '10th Pass';
            }
            document.getElementById('profile-builder-overlay').style.display = 'flex';
        });
    }

    // Track avatar data URL in memory (set by upload or random)
    let pendingAvatarUrl = '';

    // Called by file input onchange
    window.handleAvatarUpload = function(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            pendingAvatarUrl = e.target.result;
            const av = document.getElementById('modal-avatar');
            if (av) {
                av.innerHTML = `<img src="${pendingAvatarUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
                av.style.background = 'transparent';
            }
        };
        reader.readAsDataURL(file);
    };

    // Called by Random Avatar button
    window.randomAvatar = function() {
        const seed = Math.random().toString(36).substring(2, 9);
        const styles = ['adventurer', 'bottts', 'fun-emoji', 'lorelei', 'micah', 'pixel-art'];
        const style = styles[Math.floor(Math.random() * styles.length)];
        pendingAvatarUrl = `https://api.dicebear.com/7.x/${style}/svg?seed=${seed}`;
        const av = document.getElementById('modal-avatar');
        if (av) {
            av.innerHTML = `<img src="${pendingAvatarUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
            av.style.background = 'transparent';
        }
    };

    window.saveUserProfile = function() {
        const profile = {
            name: document.getElementById('pb-name').value,
            age: parseInt(document.getElementById('pb-age').value) || 0,
            gender: document.getElementById('pb-gender').value,
            state: document.getElementById('pb-state').value,
            income: parseInt(document.getElementById('pb-income').value) || 0,
            occupation: document.getElementById('pb-occupation').value,
            category: document.getElementById('pb-category').value,
            education: document.getElementById('pb-education').value,
            avatarUrl: pendingAvatarUrl  // save avatar too
        };
        localStorage.setItem('govassist_profile', JSON.stringify(profile));

        // Apply avatar to sidebar immediately
        const sidebarAv = document.getElementById('sidebar-avatar');
        if (sidebarAv) {
            if (pendingAvatarUrl) {
                sidebarAv.innerHTML = `<img src="${pendingAvatarUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
            } else {
                sidebarAv.innerHTML = `<i class="fa-solid fa-user"></i>`;
            }
        }

        // Update display name in sidebar
        if (profile.name) {
            const dn = document.getElementById('display-name');
            if (dn) dn.textContent = profile.name;
        }

        document.getElementById('profile-builder-overlay').style.display = 'none';
        addMessage("Your profile has been saved successfully! I will now automatically prioritize schemes that match your profile.", "ai", false, false);
    };


    // --- Feature 3: Bookmarks ---
    function getBookmarks() {
        try { return JSON.parse(localStorage.getItem('govassist_bookmarks')) || []; }
        catch(e) { return []; }
    }
    
    window.toggleBookmark = function(schemeName) {
        let bookmarks = getBookmarks();
        if(bookmarks.includes(schemeName)) {
            bookmarks = bookmarks.filter(b => b !== schemeName);
            showToast(`Removed "${schemeName}" from bookmarks.`, "info");
        } else {
            bookmarks.push(schemeName);
            showToast(`Added "${schemeName}" to bookmarks!`, "success");
        }
        localStorage.setItem('govassist_bookmarks', JSON.stringify(bookmarks));
    };

    document.getElementById('bookmarks-btn')?.addEventListener('click', () => {
        const bookmarks = getBookmarks();
        const container = document.getElementById('bookmarks-list-container');
        if(bookmarks.length === 0) {
            container.innerHTML = `<p style="color:var(--text-secondary);">You haven't bookmarked any schemes yet.</p>`;
        } else {
            let html = '';
            bookmarks.forEach(b => {
                html += `<div style="padding:15px; border:1px solid var(--border-color); border-radius:8px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
                    <span style="color:var(--text-primary); font-weight:500;">${b}</span>
                    <button onclick="window.selectSpecificScheme('${b.replace(/'/g, "\\'")}')" style="background:var(--accent-orange); color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer;">View</button>
                </div>`;
            });
            container.innerHTML = html;
        }
        document.getElementById('bookmarks-overlay').style.display = 'flex';
    });



    // --- Feature 4: State Map Explorer ---
    document.getElementById('map-explorer-btn')?.addEventListener('click', () => {
        const states = ["Andhra Pradesh","Assam","Bihar","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];
        const grid = document.getElementById('state-btn-grid');
        grid.innerHTML = '';
        states.forEach(st => {
            const btn = document.createElement('button');
            btn.innerText = st;
            btn.style.cssText = "background:transparent; border:1px solid var(--border-color); color:var(--text-primary); padding:6px 12px; border-radius:20px; cursor:pointer; font-size:13px; transition:0.2s;";
            btn.onmouseover = () => btn.style.borderColor = 'var(--accent-orange)';
            btn.onmouseout = () => btn.style.borderColor = 'var(--border-color)';
            btn.onclick = () => {
                let matches = [];
                for(let cat in schemeDatabase) {
                    schemeDatabase[cat].forEach(s => {
                        if((s.state && s.state.toLowerCase().includes(st.toLowerCase())) || (s.eligibility && s.eligibility.toLowerCase().includes(st.toLowerCase()))) {
                            matches.push(s);
                        }
                    });
                }
                const res = document.getElementById('state-schemes-result');
                if(matches.length===0) res.innerHTML = `<p style="color:var(--text-secondary);margin-top:15px;">No state-specific schemes found for ${st}. (Check national schemes)</p>`;
                else {
                    let rHtml = `<h4 style="margin-top:15px;">Found ${matches.length} schemes for ${st}:</h4><ul style="padding-left:20px; color:var(--text-primary); max-height:200px; overflow-y:auto;">`;
                    matches.slice(0, 20).forEach(m => {
                        rHtml += `<li><a href="#" style="color:var(--accent-orange);text-decoration:none;" onclick="window.selectSpecificScheme('${m.name.replace(/'/g, "\\'")}'); document.getElementById('map-overlay').style.display='none';">${m.name}</a></li>`;
                    });
                    if(matches.length > 20) rHtml += `<li>...and ${matches.length - 20} more.</li>`;
                    rHtml += `</ul>`;
                    res.innerHTML = rHtml;
                }
            };
            grid.appendChild(btn);
        });
        document.getElementById('state-schemes-result').innerHTML = '';
        document.getElementById('map-overlay').style.display = 'flex';
    });

    // --- Feature 2: Scheme Comparison ---
    let comparisonQueue = [];
    window.toggleCompare = function(schemeName) {
        if(comparisonQueue.includes(schemeName)) {
            comparisonQueue = comparisonQueue.filter(s => s !== schemeName);
        } else {
            if(comparisonQueue.length >= 3) {
                showToast("You can only compare up to 3 schemes at a time.", "error");
                return;
            }
            comparisonQueue.push(schemeName);
        }
        
        const bar = document.getElementById('compare-bar');
        const text = document.getElementById('compare-bar-text');
        if(comparisonQueue.length > 0) {
            bar.style.display = 'flex';
            text.innerText = `${comparisonQueue.length} scheme(s) selected`;
        } else {
            bar.style.display = 'none';
        }
    };
    window.clearComparison = function() {
        comparisonQueue = [];
        document.getElementById('compare-bar').style.display = 'none';
    };
    window.openComparison = function() {
        if(comparisonQueue.length < 2) {
            showToast("Please select at least 2 schemes to compare.", "error");
            return;
        }
        
        let allSchemesMap = {};
        for(let cat in schemeDatabase) {
            schemeDatabase[cat].forEach(s => allSchemesMap[s.name] = s);
        }
        
        let html = `<table style="width:100%; border-collapse:collapse; color:var(--text-primary); text-align:left;">`;
        html += `<thead><tr style="border-bottom:2px solid var(--border-color);"><th>Feature</th>`;
        comparisonQueue.forEach(name => html += `<th>${name}</th>`);
        html += `</tr></thead><tbody>`;
        
        html += `<tr style="border-bottom:1px solid var(--border-color);"><td style="padding:10px;font-weight:600;color:var(--text-secondary);">Category</td>`;
        comparisonQueue.forEach(name => {
            const sc = allSchemesMap[name];
            html += `<td style="padding:10px;">${sc ? (sc._category || 'N/A') : ''}</td>`;
        });
        html += `</tr>`;
        
        html += `<tr style="border-bottom:1px solid var(--border-color);"><td style="padding:10px;font-weight:600;color:var(--text-secondary);">Description</td>`;
        comparisonQueue.forEach(name => {
            const sc = allSchemesMap[name];
            html += `<td style="padding:10px; font-size:13px;">${sc ? (sc.desc || '').substring(0, 150)+'...' : ''}</td>`;
        });
        html += `</tr>`;
        
        html += `<tr style="border-bottom:1px solid var(--border-color);"><td style="padding:10px;font-weight:600;color:var(--text-secondary);">Eligibility</td>`;
        comparisonQueue.forEach(name => {
            const sc = allSchemesMap[name];
            html += `<td style="padding:10px; font-size:13px;">${sc ? (sc.eligibility || '').substring(0, 150)+'...' : ''}</td>`;
        });
        html += `</tr>`;
        
        html += `</tbody></table>`;
        
        document.getElementById('comparison-table-container').innerHTML = html;
        document.getElementById('comparison-overlay').style.display = 'flex';
    };

    // --- Feature 5: Document Checklist PDF Generator ---
    window.generateChecklistPDF = function(schemeName) {
        if(!window.jspdf || !window.jspdf.jsPDF) {
            showToast("PDF engine is still loading. Please try again.", "info");
            return;
        }
        const doc = new window.jspdf.jsPDF();
        const profile = getUserProfile();
        
        doc.setFontSize(22);
        doc.setTextColor(249, 115, 22); 
        doc.text("GovAssist AI - Checklist", 20, 20);
        
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text(`Scheme: ${schemeName}`, 20, 35);
        
        if(profile && profile.name) {
            doc.text(`Applicant Name: ${profile.name}`, 20, 45);
        }
        
        doc.setFontSize(12);
        doc.text("Required Documents (General Checklist):", 20, 60);
        
        const docs = [
            "1. Aadhaar Card (For Identity and Address Proof)",
            "2. PAN Card",
            "3. Recent Passport Size Photographs",
            "4. Bank Account Passbook (For Direct Benefit Transfer)",
            "5. Income Certificate (If applicable)",
            "6. Caste / Category Certificate (If applicable)",
            "7. Domicile / Residence Certificate"
        ];
        
        let y = 75;
        docs.forEach(d => {
            doc.text(d, 25, y);
            y += 10;
        });
        
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text("Note: This is an auto-generated checklist based on common requirements.", 20, y+15);
        doc.text("Please verify specific requirements on the official government portal.", 20, y+22);
        
        doc.save(`${schemeName.substring(0,20).replace(/ /g, '_')}_Checklist.pdf`);
    };

    // --- Feature 9: Export Chat as PDF ---
    document.getElementById('export-chat-btn')?.addEventListener('click', async () => {
        if(!window.html2canvas || !window.jspdf) {
            showToast("Export engine loading. Try again.", "info");
            return;
        }
        try {
            const chatEl = document.getElementById('chat-messages');
            const originalMaxHeight = chatEl.style.maxHeight;
            const originalOverflow = chatEl.style.overflow;
            
            chatEl.style.maxHeight = 'none';
            chatEl.style.overflow = 'visible';
            
            const canvas = await window.html2canvas(chatEl, {
                scale: 1.5,
                useCORS: true,
                backgroundColor: getComputedStyle(document.body).backgroundColor
            });
            
            chatEl.style.maxHeight = originalMaxHeight;
            chatEl.style.overflow = originalOverflow;
            
            const imgData = canvas.toDataURL('image/jpeg', 0.8);
            const pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            pdf.save("GovAssist_Chat_History.pdf");
        } catch(e) {
            console.error("Export error:", e);
            showToast("Failed to export chat. The conversation may be too long.", "error");
        }
    });

    // --- Feature 10: Nearest Assistance Center Locator ---
    window.openLocator = function() {
        if(!navigator.geolocation) {
            showToast("Geolocation is not supported by your browser.", "error");
            return;
        }
        document.getElementById('locator-overlay').style.display = 'flex';
        const container = document.getElementById('locator-map-container');
        container.innerHTML = `<p style="color:var(--text-primary); text-align:center; padding-top:100px;">Requesting your location...</p>`;
        
        navigator.geolocation.getCurrentPosition((pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;
            container.innerHTML = `<iframe width="100%" height="100%" frameborder="0" scrolling="no" marginheight="0" marginwidth="0" src="https://www.openstreetmap.org/export/embed.html?bbox=${lon-0.05}%2C${lat-0.05}%2C${lon+0.05}%2C${lat+0.05}&layer=mapnik&marker=${lat}%2C${lon}"></iframe>`;
        }, (err) => {
            container.innerHTML = `<p style="color:#ef4444; text-align:center; padding-top:100px;">Location access denied or unavailable. Cannot find nearest centers.</p>`;
        });
    };

    // --- ADVANCED FEATURES LOGIC ---
    window.govassistBookmarks = JSON.parse(localStorage.getItem('govassist_bookmarks') || '[]');
    window.govassistCompareQueue = [];

    window.toggleBookmark = function(schemeName) {
        const idx = window.govassistBookmarks.indexOf(schemeName);
        if (idx > -1) {
            window.govassistBookmarks.splice(idx, 1);
            showToast(`Removed "${schemeName}" from bookmarks.`, "info");
        } else {
            window.govassistBookmarks.push(schemeName);
            showToast(`Saved "${schemeName}" to bookmarks!`, "success");
        }
        localStorage.setItem('govassist_bookmarks', JSON.stringify(window.govassistBookmarks));
    };

    window.toggleCompare = function(schemeName) {
        const idx = window.govassistCompareQueue.indexOf(schemeName);
        if (idx > -1) {
            window.govassistCompareQueue.splice(idx, 1);
        } else {
            if (window.govassistCompareQueue.length >= 3) {
                showToast("You can only compare up to 3 schemes at once.", "error");
                event.target.checked = false;
                return;
            }
            window.govassistCompareQueue.push(schemeName);
        }
        
        const compareBar = document.getElementById('compare-bar');
        const compareText = document.getElementById('compare-bar-text');
        if (window.govassistCompareQueue.length > 0) {
            compareBar.style.display = 'flex';
            compareText.innerText = window.govassistCompareQueue.length + ' schemes selected';
        } else {
            compareBar.style.display = 'none';
        }
    };

    window.clearComparison = function() {
        window.govassistCompareQueue = [];
        document.getElementById('compare-bar').style.display = 'none';
        document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    };

    window.openComparison = function() {
        if(window.govassistCompareQueue.length < 2) {
            showToast("Select at least 2 schemes to compare.", "error");
            return;
        }
        document.getElementById('comparison-overlay').style.display = 'flex';
        let tableHtml = `<table style="width:100%; border-collapse:collapse; text-align:left;">
            <thead>
                <tr>
                    <th style="padding:10px; border-bottom:2px solid var(--border-color);">Feature</th>`;
        
        const fullSchemes = [];
        window.govassistCompareQueue.forEach(sn => {
            tableHtml += `<th style="padding:10px; border-bottom:2px solid var(--border-color); color:var(--accent-orange);">${sn}</th>`;
            // find full scheme object
            let found = null;
            Object.values(schemeDatabase).forEach(catArray => {
                if(!found) found = catArray.find(s => s.name === sn);
            });
            fullSchemes.push(found || {name:sn, desc:'N/A', eligibility:'N/A'});
        });
        tableHtml += `</tr></thead><tbody>`;
        
        tableHtml += `<tr><td style="padding:10px; border-bottom:1px solid var(--border-color); font-weight:bold;">Description</td>`;
        fullSchemes.forEach(s => tableHtml += `<td style="padding:10px; border-bottom:1px solid var(--border-color);">${s.desc.substring(0,100)}...</td>`);
        tableHtml += `</tr>`;

        tableHtml += `<tr><td style="padding:10px; border-bottom:1px solid var(--border-color); font-weight:bold;">Eligibility</td>`;
        fullSchemes.forEach(s => tableHtml += `<td style="padding:10px; border-bottom:1px solid var(--border-color);">${s.eligibility.substring(0,100)}...</td>`);
        tableHtml += `</tr>`;

        tableHtml += `</tbody></table>`;
        document.getElementById('comparison-table-container').innerHTML = tableHtml;
    };

    // Sidebar button event listeners
    setTimeout(() => {
        const exportChatBtn = document.getElementById('export-chat-btn');
        if (exportChatBtn) {
            exportChatBtn.addEventListener('click', async () => {
                const chatMessages = document.getElementById('chat-messages');
                if (!window.html2canvas || !window.jspdf) {
                    showToast("PDF libraries still loading. Please try again.", "info");
                    return;
                }
                showToast("Preparing chat export...", "info");
                try {
                    const canvas = await window.html2canvas(chatMessages);
                    const imgData = canvas.toDataURL('image/png');
                    const pdf = new window.jspdf.jsPDF();
                    const imgProps= pdf.getImageProperties(imgData);
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                    pdf.save("GovAssist_Chat_History.pdf");
                } catch (e) {
                    console.error(e);
                    showToast("Failed to export chat.", "error");
                }
            });
        }

        const bookmarksBtn = document.getElementById('bookmarks-btn');
        if (bookmarksBtn) {
            bookmarksBtn.addEventListener('click', () => {
                const overlay = document.getElementById('bookmarks-overlay');
                if(overlay) overlay.style.display = 'flex';
                window.refreshBookmarksPanel();
                window.refreshBookmarksOverlay();
            });
        }
        
        // Close context menus when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.history-item')) {
                document.querySelectorAll('.history-context-menu.open').forEach(menu => {
                    menu.classList.remove('open');
                });
            }
        });
    }, 500);

    // ===================================================
    // CHAT HISTORY CONTEXT MENU ACTIONS
    // ===================================================

    window.toggleChatMenu = function(event, btn) {
        event.stopPropagation();
        const menu = btn.closest('.history-item').querySelector('.history-context-menu');
        // Close all other menus first
        document.querySelectorAll('.history-context-menu.open').forEach(m => {
            if (m !== menu) m.classList.remove('open');
        });
        menu.classList.toggle('open');
    };

    function showToast(msg) {
        const toast = document.getElementById('share-toast');
        const msgEl = document.getElementById('share-toast-msg');
        if (!toast) return;
        if(msgEl) msgEl.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    window.shareChat = function(btn) {
        const item = btn.closest('.history-item');
        const chatName = item.querySelector('.chat-title')?.textContent || 'GovAssist Chat';
        const shareUrl = window.location.href + '#chat=' + encodeURIComponent(chatName);
        // Try clipboard API first
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(shareUrl).then(() => {
                showToast('Link copied to clipboard!');
                item.querySelector('.history-context-menu').classList.remove('open');
            }).catch(() => {
                showToast('Share URL: ' + shareUrl);
            });
        } else {
            showToast('Copy this link: ' + shareUrl);
        }
    };

    window.renameChat = function(btn) {
        const item = btn.closest('.history-item');
        const titleEl = item.querySelector('.chat-title');
        const currentName = titleEl.textContent;
        const newName = prompt('Enter new chat name:', currentName);
        if (newName && newName.trim()) {
            titleEl.textContent = newName.trim();
            showToast('Chat renamed!');
        }
        item.querySelector('.history-context-menu').classList.remove('open');
    };

    window.pinChat = function(btn) {
        const item = btn.closest('.history-item');
        const isPinned = item.classList.toggle('pinned');
        const pinIcon = btn.querySelector('i');
        if(isPinned) {
            pinIcon.style.color = 'var(--accent-orange)';
            showToast('Chat pinned!');
            // Move to top of list
            const ul = item.parentElement;
            ul.insertBefore(item, ul.firstChild);
        } else {
            pinIcon.style.color = '';
            showToast('Chat unpinned.');
        }
        item.querySelector('.history-context-menu').classList.remove('open');
    };

    window.archiveChat = function(btn) {
        const item = btn.closest('.history-item');
        item.style.transition = 'opacity 0.3s, transform 0.3s';
        item.style.opacity = '0';
        item.style.transform = 'translateX(-20px)';
        setTimeout(() => { item.style.display = 'none'; }, 300);
        showToast('Chat archived.');
        item.querySelector('.history-context-menu').classList.remove('open');
    };

    window.deleteChat = async function(btn) {
        const item = btn.closest('.history-item');
        const chatName = item.querySelector('.chat-title')?.textContent || 'this chat';
        const _ok4 = await showConfirm({ title: "Delete chat?", message: `This will delete <strong>${chatName}</strong>.`, confirmText: "Delete" });
        if (_ok4) {
            item.style.transition = 'opacity 0.3s, transform 0.3s';
            item.style.opacity = '0';
            item.style.transform = 'translateX(-20px)';
            setTimeout(() => item.remove(), 300);
            showToast('Chat deleted.');
        }
        item.querySelector('.history-context-menu').classList.remove('open');
    };

    // ===================================================
    // BOOKMARKS PANEL IN SIDEBAR (User Profile Area)
    // ===================================================

    window.toggleBookmarksPanel = function() {
        const list = document.getElementById('bookmarks-panel-list');
        const btn = document.getElementById('expand-bookmarks-btn');
        if (!list) return;
        if (list.style.display === 'none') {
            list.style.display = 'block';
            if(btn) btn.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
        } else {
            list.style.display = 'none';
            if(btn) btn.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
        }
    };

    window.refreshBookmarksPanel = function() {
        const list = document.getElementById('bookmarks-panel-list');
        const panel = document.getElementById('bookmarks-panel');
        if (!list) return;

        // Show the panel if user is logged in (it is inside hidden div)
        if (panel) panel.style.display = 'block';

        if (!window.govassistBookmarks || window.govassistBookmarks.length === 0) {
            list.innerHTML = '<p style="font-size:12px; color:var(--text-secondary); margin:4px 8px;">No bookmarks yet. Bookmark a scheme to see it here.</p>';
            return;
        }

        let html = '';
        window.govassistBookmarks.forEach(sn => {
            const safeName = sn.replace(/'/g, "\\'");
            html += `
                <div style="display:flex; align-items:center; justify-content:space-between; padding:6px 8px; border-radius:6px; transition:background 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='transparent'">
                    <span style="font-size:12px; color:var(--text-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:140px;" title="${sn}">${sn}</span>
                    <div style="display:flex; gap:4px; flex-shrink:0;">
                        <button onclick="window.selectSpecificScheme('${safeName}')" title="View" style="background:transparent; border:none; color:var(--accent-orange); cursor:pointer; font-size:12px; padding:3px 6px; border-radius:4px;"><i class="fa-solid fa-arrow-right"></i></button>
                        <button onclick="window.removeBookmark('${safeName}', this)" title="Remove" style="background:transparent; border:none; color:#ef4444; cursor:pointer; font-size:12px; padding:3px 6px; border-radius:4px;"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;
        });
        list.innerHTML = html;
    };

    window.removeBookmark = function(schemeName, btn) {
        window.govassistBookmarks = window.govassistBookmarks.filter(s => s !== schemeName);
        localStorage.setItem('govassist_bookmarks', JSON.stringify(window.govassistBookmarks));
        showToast('Bookmark removed.');
        window.refreshBookmarksPanel();
        window.refreshBookmarksOverlay();
    };

    window.refreshBookmarksOverlay = function() {
        const container = document.getElementById('bookmarks-list-container');
        if (!container) return;

        if (!window.govassistBookmarks || window.govassistBookmarks.length === 0) {
            container.innerHTML = '<p style="color:var(--text-secondary);">You have no saved schemes yet. Click the <i class="fa-regular fa-bookmark"></i> icon on any scheme card to save it here.</p>';
            return;
        }

        let html = '<div style="display:flex; flex-direction:column; gap:10px;">';
        window.govassistBookmarks.forEach(sn => {
            const safeName = sn.replace(/'/g, "\\'");
            html += `
                <div style="padding:14px; border:1px solid var(--border-color); border-radius:10px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                    <span style="font-weight:600; color:var(--text-primary);">${sn}</span>
                    <div style="display:flex; gap:8px; flex-shrink:0;">
                        <button onclick="window.selectSpecificScheme('${safeName}'); document.getElementById('bookmarks-overlay').style.display='none';" class="auth-btn" style="padding:6px 12px; margin:0; width:auto; font-size:13px;">View</button>
                        <button onclick="window.removeBookmark('${safeName}', this)" style="background:#ff4d4d; border:none; color:white; padding:6px 10px; border-radius:8px; cursor:pointer; font-size:13px;"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    };

    // Updated toggleBookmark: also refreshes both panel and overlay
    window.toggleBookmark = function(schemeName) {
        const idx = window.govassistBookmarks.indexOf(schemeName);
        if (idx > -1) {
            window.govassistBookmarks.splice(idx, 1);
            showToast('Removed from bookmarks.');
        } else {
            window.govassistBookmarks.push(schemeName);
            showToast('Saved to bookmarks!');
        }
        localStorage.setItem('govassist_bookmarks', JSON.stringify(window.govassistBookmarks));
        window.refreshBookmarksPanel();
    };

    // Show bookmarks panel when user logs in
    const _origShowUserPanel = window.showUserPanel;
    window.showUserPanel = function(user) {
        if (_origShowUserPanel) _origShowUserPanel(user);
        const panel = document.getElementById('bookmarks-panel');
        if (panel) panel.classList.remove('hidden');
        window.refreshBookmarksPanel();
    };

});

