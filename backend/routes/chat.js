const express = require('express');
const axios = require('axios');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Validation for chat message
const chatValidation = [
  body('message').trim().isLength({ min: 1, max: 1000 }).withMessage('Message must be 1-1000 characters')
];

// Google Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`;

// Chat endpoint
router.post('/', chatValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message } = req.body;
    const userId = req.user.id;

    // Prepare the request for Gemini API
    const geminiPayload = {
      contents: [
        {
          parts: [
            {
              text: `You are a helpful AI assistant. Please respond to the following message in a friendly and informative way. Keep your response concise but helpful.\n\nUser message: ${message}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    };

    console.log(`Chat request from user ${userId}: ${message.substring(0, 100)}...`);

    // Make request to Gemini API
    const response = await axios.post(GEMINI_API_URL, geminiPayload, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000 // 30 second timeout
    });

    // Extract the AI response
    const aiResponse = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiResponse) {
      console.error('Invalid response structure from Gemini API:', response.data);
      return res.status(500).json({ error: 'Failed to get AI response' });
    }

    // Return the response
    res.json({
      message: aiResponse.trim(),
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Chat error:', error.response?.data || error.message);
    
    if (error.response?.status === 429) {
      return res.status(429).json({ error: 'AI service rate limit exceeded. Please try again later.' });
    } else if (error.code === 'ECONNABORTED') {
      return res.status(408).json({ error: 'AI service timeout. Please try again.' });
    } else if (error.response?.status === 400) {
      return res.status(400).json({ error: 'Invalid request to AI service.' });
    }
    
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Health check for chat service
router.get('/health', (req, res) => {
  const hasApiKey = !!GEMINI_API_KEY;
  res.json({ 
    status: 'OK',
    geminiConfigured: hasApiKey,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;