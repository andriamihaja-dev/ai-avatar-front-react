import { useRef, useState } from "react";
import { sendMessage, getSpeech } from "../utils/api";
import AvatarCanvas from "../components/AvatarCanvas";

export default function LiveTest() {
  const [input, setInput] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const avatarRef = useRef<any>(null);

  const handleSend = async () => {
    if (!input.trim()) return;

    setLoading(true);
    try {
      const aiReply = await sendMessage(input);
      setResponse(aiReply.reply);

      const audioUrl = await getSpeech(aiReply.reply);
      const audio = new Audio(audioUrl);
      const audioContext = new AudioContext();
      const source = audioContext.createMediaElementSource(audio);
      const analyser = audioContext.createAnalyser();
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      source.connect(analyser);
      analyser.connect(audioContext.destination);

      const updateMouth = () => {
        analyser.getByteTimeDomainData(dataArray);
        // Normalize volume between 0 and 1
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = (dataArray[i] - 128) / 128;
          sum += val * val;
        }
        const volume = Math.sqrt(sum / dataArray.length);
        if (avatarRef.current?.animateMouth) {
          avatarRef.current.animateMouth(volume * 2); // volume scale
        }
        if (!audio.paused) {
          requestAnimationFrame(updateMouth);
        } else if (avatarRef.current?.resetMouth) {
          console.log("Audio ended, resetting mouth");
          avatarRef.current.resetMouth();
        }
      };

      audio.play();
      updateMouth();
    } catch (err) {
      console.error("Error handling message:", err);
    } finally {
      setLoading(false);
    }
  };
  const handleClearMemory = async () => {
    try {
      await fetch("http://localhost:8000/memory/clean-memories", {
        method: "POST",
      });
      alert("Memory cleared.");
    } catch (error) {
      console.error("Error clearing memory:", error);
    }
  };

  const handleViewMemory = async () => {
    try {
      const res = await fetch("http://localhost:8000/memory/get-memory");
      const data = await res.json();
      alert("Current memory:\n" + JSON.stringify(data.messages, null, 2));
    } catch (error) {
      console.error("Error fetching memory:", error);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_600px] h-screen bg-gray-50">
      {/* Chat Panel */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-800 mb-4">🧠 Chat with AI</h2>

          <div className="min-h-[200px] bg-white p-4 rounded-lg shadow-inner border text-gray-800 mb-4 overflow-auto max-h-60">
            {response ? (
              <p className="whitespace-pre-wrap">🤖 {response}</p>
            ) : (
              <p className="text-gray-400 italic">AI response will appear here...</p>
            )}
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="w-full h-28 p-4 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Type your thoughts..."
          />

          {/* Buttons Row */}
          <div className="mt-4 flex flex-wrap gap-4">
            <button
              onClick={handleSend}
              disabled={loading}
              className="bg-blue-600 text-white font-medium py-3 px-6 rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send"}
            </button>

            <button
              onClick={handleClearMemory}
              className="bg-red-500 text-white font-medium py-3 px-6 rounded-lg hover:bg-red-600 transition"
            >
              🧹 Clear Memory
            </button>

            <button
              onClick={handleViewMemory}
              className="bg-gray-500 text-white font-medium py-3 px-6 rounded-lg hover:bg-gray-600 transition"
            >
              👁 View Memory
            </button>
          </div>
        </div>
      </div>

      {/* Avatar Panel */}
      <div className="bg-white border-l p-6 flex flex-col">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">🧍 Avatar</h2>
        <div className="flex-1 bg-gray-100 border rounded-xl shadow-inner flex items-center justify-center text-gray-500 text-lg">
          <AvatarCanvas ref={avatarRef} />
        </div>
      </div>
    </div>
  );

}
