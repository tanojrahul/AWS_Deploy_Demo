import { useState, useRef, useEffect } from "react";
import {
  Box,
  Container,
  Paper,
  TextField,
  IconButton,
  Typography,
  Avatar,
  Chip,
  Switch,
  FormControlLabel,
  Tooltip,
  CircularProgress,
  Alert,
} from "@mui/material";
import {
  Send as SendIcon,
  SmartToy as BotIcon,
  Person as UserIcon,
  Psychology as ThinkIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import "./App.css";

const API_BASE = "http://127.0.0.1:5000";

function App() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: "bot",
      content: "Hello! I'm your AI assistant. How can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [enableThinking, setEnableThinking] = useState(true);
  const [forceReload, setForceReload] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      type: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setError("");

    try {
      const response = await axios.post(`${API_BASE}/chat`, {
        query: input,
        think: enableThinking,
        force_reload: forceReload,
        max_new_tokens: 512,
        history: messages
          .filter((m) => m.type !== "system")
          .map((m) => ({
            role: m.type === "user" ? "user" : "assistant",
            content: m.content,
          })),
      });

      const botMessage = {
        id: Date.now() + 1,
        type: "bot",
        content: response.data.response,
        thinking: response.data.thinking,
        meta: response.data.meta,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to get response from server"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 1,
        type: "bot",
        content: "Hello! I'm your AI assistant. How can I help you today?",
        timestamp: new Date(),
      },
    ]);
    setError("");
  };

  return (
    <Box
      className="app-container"
      sx={{
        minHeight: "100vh",
        width: "100vw",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 1, sm: 2, md: 3 },
        boxSizing: "border-box",
      }}
    >
      <Container 
        maxWidth="lg" 
        sx={{ 
          display: "flex", 
          justifyContent: "center", 
          alignItems: "center",
          minHeight: "100vh",
          px: { xs: 1, sm: 2, md: 3 }
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{ width: "100%", maxWidth: "900px" }}
        >
          <Paper
            elevation={24}
            className="chat-container"
            sx={{
              height: { xs: "95vh", sm: "90vh", md: "85vh", lg: "80vh" },
              maxHeight: "800px",
              minHeight: { xs: "500px", sm: "600px", md: "700px" },
              width: "100%",
              display: "flex",
              flexDirection: "column",
              borderRadius: { xs: 2, sm: 3, md: 4 },
              overflow: "hidden",
              backdropFilter: "blur(20px)",
              background: "rgba(255, 255, 255, 0.95)",
              mx: "auto",
            }}
          >
            {/* Header */}
            <Box
              sx={{
                p: { xs: 2, sm: 3 },
                background: "linear-gradient(90deg, #667eea 0%, #764ba2 100%)",
                color: "white",
              }}
            >
              <Typography
                variant={{ xs: "h6", sm: "h5" }}
                fontWeight="bold"
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <BotIcon />
                Qwen AI Assistant
              </Typography>

              {/* Controls */}
              <Box
                sx={{
                  mt: 2,
                  display: "flex",
                  gap: { xs: 1, sm: 2 },
                  flexWrap: "wrap",
                  alignItems: "center",
                  fontSize: { xs: "0.875rem", sm: "1rem" }
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={enableThinking}
                      onChange={(e) => setEnableThinking(e.target.checked)}
                      sx={{ "& .MuiSwitch-thumb": { bgcolor: "white" } }}
                    />
                  }
                  label="Thinking Mode"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={forceReload}
                      onChange={(e) => setForceReload(e.target.checked)}
                      sx={{ "& .MuiSwitch-thumb": { bgcolor: "white" } }}
                    />
                  }
                  label="Force Reload Model"
                />
                <Tooltip title="Clear Chat">
                  <IconButton onClick={clearChat} sx={{ color: "white" }}>
                    <RefreshIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>

            {/* Messages */}
            <Box
              ref={chatContainerRef}
              sx={{
                flex: 1,
                overflow: "auto",
                p: { xs: 1, sm: 2 },
                background:
                  "linear-gradient(to bottom, rgba(255,255,255,0.9), rgba(248,250,252,0.9))",
              }}
            >
              <AnimatePresence>
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
              </AnimatePresence>

              {isLoading && <TypingIndicator />}
              <div ref={messagesEndRef} />
            </Box>

            {/* Error Display */}
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <Alert severity="error" sx={{ m: { xs: 1, sm: 2 }, mt: 0 }}>
                  {error}
                </Alert>
              </motion.div>
            )}

            {/* Input */}
            <Box sx={{ p: { xs: 2, sm: 3 }, pt: 1 }}>
              <Box 
                sx={{ 
                  display: "flex", 
                  gap: { xs: 1, sm: 2 }, 
                  alignItems: "flex-end",
                  flexDirection: { xs: "column", sm: "row" }
                }}
              >
                <TextField
                  fullWidth
                  multiline
                  maxRows={4}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message here..."
                  disabled={isLoading}
                  variant="outlined"
                  sx={{
                    mb: { xs: 1, sm: 0 },
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 3,
                      fontSize: { xs: "0.875rem", sm: "1rem" },
                      "&:hover": {
                        "& .MuiOutlinedInput-notchedOutline": {
                          borderColor: "#667eea",
                        },
                      },
                    },
                  }}
                />
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <IconButton
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading}
                    sx={{
                      bgcolor: "#667eea",
                      color: "white",
                      width: { xs: 44, sm: 48 },
                      height: { xs: 44, sm: 48 },
                      alignSelf: { xs: "center", sm: "flex-end" },
                      "&:hover": {
                        bgcolor: "#764ba2",
                        transform: "translateY(-2px)",
                      },
                      "&:disabled": {
                        bgcolor: "#ccc",
                      },
                      transition: "all 0.2s ease",
                    }}
                  >
                    {isLoading ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      <SendIcon />
                    )}
                  </IconButton>
                </motion.div>
              </Box>
            </Box>
          </Paper>
        </motion.div>
      </Container>
    </Box>
  );
}

const MessageBubble = ({ message }) => {
  const isBot = message.type === "bot";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      style={{
        display: "flex",
        justifyContent: isBot ? "flex-start" : "flex-end",
        marginBottom: 16,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          gap: 1,
          maxWidth: { xs: "90%", sm: "80%", md: "70%" },
          width: "fit-content",
        }}
      >
        {isBot && (
          <motion.div
            whileHover={{ scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <Avatar sx={{ 
              bgcolor: "#667eea", 
              width: { xs: 28, sm: 32 }, 
              height: { xs: 28, sm: 32 } 
            }}>
              <BotIcon fontSize="small" />
            </Avatar>
          </motion.div>
        )}

        <Box>
          <motion.div
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 400 }}
          >
            <Paper
              elevation={2}
              sx={{
                p: 2,
                borderRadius: isBot
                  ? "20px 20px 20px 8px"
                  : "20px 20px 8px 20px",
                bgcolor: isBot ? "rgba(102, 126, 234, 0.1)" : "#667eea",
                color: isBot ? "text.primary" : "white",
                cursor: "default",
                transition: "all 0.2s ease",
                "&:hover": {
                  elevation: 4,
                  transform: "translateY(-1px)",
                },
              }}
            >
              <Typography 
                variant="body1" 
                sx={{ 
                  whiteSpace: "pre-wrap",
                  fontSize: { xs: "0.875rem", sm: "1rem" },
                  lineHeight: { xs: 1.4, sm: 1.6 }
                }}
              >
                {message.content}
              </Typography>

              {message.thinking && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ delay: 0.2 }}
                >
                  <Box
                    sx={{
                      mt: 2,
                      pt: 2,
                      borderTop: "1px solid rgba(0,0,0,0.1)",
                    }}
                  >
                    <Chip
                      icon={<ThinkIcon />}
                      label="Thinking Process"
                      size="small"
                      sx={{ mb: 1 }}
                    />
                    <Typography
                      variant="body2"
                      sx={{ opacity: 0.8, fontStyle: "italic" }}
                    >
                      {message.thinking}
                    </Typography>
                  </Box>
                </motion.div>
              )}

              {message.meta && (
                <Box sx={{ mt: 1, display: "flex", gap: 1, flexWrap: "wrap" }}>
                  <Chip
                    size="small"
                    label={`${message.meta.total_tokens} tokens`}
                  />
                  <Chip
                    size="small"
                    label={`${message.meta.max_new_tokens} max`}
                  />
                </Box>
              )}
            </Paper>
          </motion.div>
        </Box>

        {!isBot && (
          <motion.div
            whileHover={{ scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <Avatar sx={{ 
              bgcolor: "#764ba2", 
              width: { xs: 28, sm: 32 }, 
              height: { xs: 28, sm: 32 } 
            }}>
              <UserIcon fontSize="small" />
            </Avatar>
          </motion.div>
        )}
      </Box>
    </motion.div>
  );
};

const TypingIndicator = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    style={{ display: "flex", justifyContent: "flex-start", marginBottom: 16 }}
  >
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Avatar sx={{ 
        bgcolor: "#667eea", 
        width: { xs: 28, sm: 32 }, 
        height: { xs: 28, sm: 32 } 
      }}>
        <BotIcon fontSize="small" />
      </Avatar>
      <Paper
        elevation={2}
        sx={{
          p: 2,
          borderRadius: "20px 20px 20px 8px",
          bgcolor: "rgba(102, 126, 234, 0.1)",
          display: "flex",
          alignItems: "center",
          gap: 1,
        }}
      >
        <Typography variant="body2" sx={{ mr: 1 }}>
          Thinking...
        </Typography>
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.15,
            }}
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: "#667eea",
            }}
          />
        ))}
      </Paper>
    </Box>
  </motion.div>
);

export default App;
