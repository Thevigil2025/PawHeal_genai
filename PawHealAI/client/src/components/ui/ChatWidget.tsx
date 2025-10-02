// client/src/components/ui/ChatWidget.tsx

import React, { useState, useRef, useEffect } from 'react';
// Assuming you have a basic Button and Input component in your UI library
import { Button } from './button'; 
import { Input } from './input'; 

// Define message types
type Message = {
  text: string;
  sender: 'user' | 'ai';
};

const ChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages, isOpen]);

  // Initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
        setMessages([{
            text: "Hello! I'm PawHeal AI. Ask me about general pet symptoms or non-emergency first aid for your dog or cat!",
            sender: 'ai'
        }]);
    }
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    
    setMessages(prev => [...prev, { text: userMessage, sender: 'user' }]);
    setInputValue('');
    setIsLoading(true);

    try {
      // 💡 CRITICAL: Calling the specific backend port 5001
      const response = await fetch('http://localhost:5001/api/chat', { 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.ok) {
        // If the server returns an error (like the 503 we set in chat.routes.ts)
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();
      const aiReply = data.reply || "Sorry, I didn't get a clear response. Can you rephrase?";
      
      setMessages(prev => [...prev, { text: aiReply, sender: 'ai' }]);

    } catch (error) {
      console.error('PawHeal AI Fetch Error:', error);
      // Display a user-friendly error message
      setMessages(prev => [...prev, { 
          text: "Error: Could not connect to the AI service. Please ensure your backend is running on port 5001.", 
          sender: 'ai' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Rendering Functions ---

  const renderMessage = (message: Message, index: number) => (
    <div key={index} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-2`}>
      <div 
        className={`max-w-[80%] rounded-xl p-3 text-sm shadow-md ${
          message.sender === 'user' 
            ? 'bg-indigo-600 text-white' 
            : 'bg-gray-100 text-gray-800'
        }`}
      >
        {message.text}
      </div>
    </div>
  );

  return (
    <>
      {/* 1. The main chat widget window */}
      <div
        className={`fixed bottom-20 right-4 w-80 h-[400px] bg-white border border-gray-300 rounded-xl shadow-2xl z-[1000] transition-all duration-300 ease-in-out ${
          isOpen ? 'scale-100 opacity-100' : 'scale-90 opacity-0 pointer-events-none'
        }`}
      >
        {/* ... (Header, Messages Display, Input Form UI code here) ... */}
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-3 bg-indigo-600 text-white font-bold rounded-t-xl flex justify-between items-center">
            PawHeal AI Assistant 🐾
            <button 
                onClick={() => setIsOpen(false)} 
                className="text-white hover:text-gray-200"
                aria-label="Close Chat"
            >
                &times;
            </button>
          </div>

          {/* Messages Display Area */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2">
            {messages.map(renderMessage)}
            <div ref={messagesEndRef} />
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-600 rounded-xl p-3 text-sm animate-pulse">
                    PawHealBot is typing...
                </div>
              </div>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSendMessage} className="p-3 border-t">
            <div className="flex space-x-2">
              <Input
                type="text"
                placeholder="Ask about your pet..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isLoading}
                className="flex-1"
              />
              <Button type="submit" disabled={isLoading || !inputValue.trim()} className="bg-indigo-600 hover:bg-indigo-700">
                Send
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* 2. The toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 bg-indigo-600 text-white p-4 rounded-full shadow-lg hover:bg-indigo-700 transition-all z-[1001] text-xl"
      >
        {isOpen ? '✖️' : '💬'} 
      </button>
    </>
  );
};

export default ChatWidget;