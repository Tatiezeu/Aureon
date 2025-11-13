// screens/AureonChat.jsx
import React, { useState, useRef, useEffect } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform,
  Clipboard,
  Alert
} from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
// import { Ionicons } from "@expo/vector-icons";
import Ionicons from "react-native-vector-icons/Ionicons";
import Markdown from 'react-native-markdown-display';

const STORAGE_KEY = "aureon_chat_messages";

const AureonChat = ({ navigation }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef();

  // Load messages from AsyncStorage on mount
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const storedMessages = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedMessages) {
          setMessages(JSON.parse(storedMessages));
        } else {
          // Initialize with welcome message if none stored
          setMessages([{ id: 1, text: "Hello! I'm Aureon AI. How can I help you today?", sender: "ai" }]);
        }
      } catch (error) {
        console.log("Failed to load messages:", error);
        setMessages([{ id: 1, text: "Hello! I'm Aureon AI. How can I help you today?", sender: "ai" }]);
      }
    };
    loadMessages();
  }, []);

  // Save messages to AsyncStorage whenever messages change
  useEffect(() => {
    const saveMessages = async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
      } catch (error) {
        console.log("Failed to save messages:", error);
      }
    };
    saveMessages();
  }, [messages]);

  // Get token with error handling
  const getToken = async () => {
    try {
      const token = await AsyncStorage.getItem("access_token");
      if (token) {
        console.log("Token retrieved:", token.substring(0, 20) + "...");
        return token;
      } else {
        console.log("No token found");
        return null;
      }
    } catch (error) {
      console.log("Error getting token:", error);
      return null;
    }
  };

  // Send message to backend and update state
  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { id: Date.now(), text: input, sender: "user" };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const token = await getToken();
      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch("http://172.20.10.2:8000/api/chat/ask/", {
        method: "POST",
        headers,
        body: JSON.stringify({ message: userMessage.text }),
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      const data = await response.json();
      const aiMessage = {
        id: Date.now() + 1,
        text: data.reply || "Sorry, I didn't get a response.",
        sender: "ai"
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        text: "Error connecting to the server. Please try again later.",
        sender: "ai"
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  // Scroll to bottom when messages or typing state changes
  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages, isTyping]);

  const copyToClipboard = (text) => {
    Clipboard.setString(text);
    Alert.alert("Copied!", "Message copied to clipboard.");
  };

  // Clear conversation with confirmation
  const clearConversation = () => {
    Alert.alert(
      "Clear Conversation",
      "Are you sure you want to delete all messages?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: () => {
            setMessages([{ id: 1, text: "Hello! I'm Aureon AI. How can I help you today?", sender: "ai" }]);
            AsyncStorage.removeItem(STORAGE_KEY).catch(e => console.log("Failed to clear storage", e));
          } 
        }
      ]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate("Home")}>
          <Ionicons name="arrow-back" size={26} color="#001f4d" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aureon AI</Text>
        <TouchableOpacity onPress={clearConversation} style={{ paddingHorizontal: 10 }}>
          <Ionicons name="trash-outline" size={24} color="#001f4d" />
        </TouchableOpacity>
      </View>

      {/* Chat Area */}
      <ScrollView 
        style={styles.chatContainer} 
        ref={scrollViewRef} 
        contentContainerStyle={{ paddingVertical: 10 }}
      >
        {messages.map((msg) => (
          <View 
            key={msg.id} 
            style={[styles.messageBubble, msg.sender === "user" ? styles.userBubble : styles.aiBubble]}
          >
            <Markdown style={msg.sender === "user" ? markdownUser : markdownAI}>
              {msg.text}
            </Markdown>
            <TouchableOpacity 
              style={styles.copyButton} 
              onPress={() => copyToClipboard(msg.text)}
            >
              <Ionicons 
                name="copy-outline" 
                size={16} 
                color={msg.sender === "user" ? "#001f4d" : "#FFD700"} 
              />
            </TouchableOpacity>
          </View>
        ))}
        {isTyping && (
          <View style={[styles.messageBubble, styles.aiBubble]}>
            <Text style={styles.aiText}>Aureon AI is typing...</Text>
          </View>
        )}
      </ScrollView>

      {/* Input Area */}
      <View style={styles.inputWrapper}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor="#ccc"
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Ionicons name="send" size={24} color="#001f4d" />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const markdownUser = {
  body: { color: "#001f4d", fontSize: 16 }
};

const markdownAI = {
  body: { color: "#FFD700", fontSize: 16 }
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#001f4d" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: "#FFD700",
    paddingHorizontal: 10,
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#001f4d", textAlign: "center", flex: 1 },
  chatContainer: { flex: 1, paddingHorizontal: 10 },
  messageBubble: {
    maxWidth: "80%",
    padding: 12,
    borderRadius: 20,
    marginVertical: 5,
    position: "relative"
  },
  userBubble: {
    backgroundColor: "#FFD700",
    alignSelf: "flex-end",
    borderTopRightRadius: 5,
  },
  aiBubble: {
    backgroundColor: "#003366",
    alignSelf: "flex-start",
    borderTopLeftRadius: 5,
  },
  userText: { color: "#001f4d", fontSize: 16 },
  aiText: { color: "#FFD700", fontSize: 16 },
  copyButton: {
    position: "absolute",
    top: 5,
    right: 5,
  },
  inputWrapper: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    backgroundColor: "#001f4d",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#003366",
    borderRadius: 25,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  sendButton: {
    backgroundColor: "#FFD700",
    padding: 10,
    borderRadius: 205,
    marginLeft: 5,
  },
});

export default AureonChat;