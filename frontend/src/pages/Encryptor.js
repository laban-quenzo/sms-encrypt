import React, { useState } from "react";
import UserChat from "./UserChat";

const keypad = {
  2: ['A','B','C'], 3: ['D','E','F'], 4: ['G','H','I'],
  5: ['J','K','L'], 6: ['M','N','O'], 7: ['P','Q','R','S'],
  8: ['T','U','V'], 9: ['W','X','Y','Z']
};

function Encryptor() {
  const [text, setText] = useState("");
  const [view, setView] = useState("encryptor"); // "encryptor" or "chat"

  const encrypt = (str) => {
    let result = str.toUpperCase().split("").map(char => {
      if (char === " ") return " ";
      for (let key in keypad) {
        let index = keypad[key].indexOf(char);
        if (index !== -1) return `${key}^${index + 1}`;
      }
      return char;
    });
    return result.join(" ");
  };

  const decrypt = (str) => {
    if (!str) return "";
    const tokens = str.split(/\s+/);
    const result = tokens.map(tok => {
      if (tok === "") return '';
      if (tok === " ") return ' ';
      if (tok.includes('^')) {
        const [key, idx] = tok.split('^');
        const arr = keypad[key];
        if (!arr) return tok;
        const i = parseInt(idx, 10) - 1;
        return arr[i] || tok;
      }
      return tok;
    }).join("");
    return result.toLowerCase();
  };

  const isEncoded = text.includes('^');
  const result = isEncoded ? decrypt(text) : encrypt(text);

  return (
    <div>
      <div style={{ marginBottom: "100px" }}>
        <button 
          onClick={() => setView("encryptor")}
          style={{ 
            padding: "10px 20px", 
            marginRight: "10px",
            backgroundColor: view === "encryptor" ? "#123357" : "#ccc",
            color: view === "encryptor" ? "white" : "black",
            cursor: "pointer"
          }}
        >
          Encryptor
        </button>
        <button 
          onClick={() => setView("chat")}
          style={{ 
            padding: "10px 20px",
            backgroundColor: view === "chat" ? "#007bff" : "#1c0a0a",
            color: view === "chat" ? "white" : "black",
            cursor: "pointer"
          }}
        >
          Chat with Users
        </button>
      </div>

      {view === "encryptor" ? (
        <div className="container">
          <h1>SMS Encryptor/Decryptor</h1>
          <textarea 
            placeholder="Type message or paste encoded text..." 
            value={text} 
            onChange={e => setText(e.target.value)}
            rows="8"
            style={{ width: "100%", padding: "10px" }}
          />
          <p><strong>{isEncoded ? "Decoded" : "Encoded"}:</strong> {result}</p>
        </div>
      ) : (
        <UserChat />
      )}
    </div>
  );
}



export default Encryptor;
