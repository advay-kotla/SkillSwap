import { useEffect, useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useMessages, Conversation } from "@/hooks/useMessages";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MessageCircle,
  Send,
  Search,
  ArrowLeft,
  Check,
  CheckCheck,
  User,
  Sparkles,
  X,
  FileText,
  Zap,
  Heart,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { format, isToday, isYesterday } from "date-fns";

const TypingIndicator = () => (
  <div className="flex items-center gap-2 px-4 py-3">
    <div className="flex gap-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent"
          animate={{ 
            y: [0, -6, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.15,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
    <span className="text-xs text-muted-foreground font-medium">typing...</span>
  </div>
);

const OnlineIndicator = ({ pulse = true }: { pulse?: boolean }) => (
  <div className="absolute -bottom-0.5 -right-0.5">
    <motion.div
      className="w-3.5 h-3.5 bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full border-2 border-card shadow-lg shadow-emerald-500/30"
      animate={pulse ? { scale: [1, 1.3, 1], opacity: [1, 0.8, 1] } : {}}
      transition={{ duration: 2, repeat: Infinity }}
    />
    {pulse && (
      <motion.div
        className="absolute inset-0 w-3.5 h-3.5 bg-emerald-400 rounded-full"
        animate={{ scale: [1, 2], opacity: [0.6, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
    )}
  </div>
);

// Floating particles for empty state
const FloatingElement = ({ delay, children }: { delay: number; children: React.ReactNode }) => (
  <motion.div
    className="absolute text-primary/20"
    initial={{ opacity: 0 }}
    animate={{ 
      opacity: [0.2, 0.5, 0.2],
      y: [0, -20, 0],
      x: [0, 10, 0],
      rotate: [0, 10, -10, 0],
    }}
    transition={{ 
      duration: 4 + delay,
      repeat: Infinity,
      delay,
      ease: "easeInOut",
    }}
  >
    {children}
  </motion.div>
);

const Messages = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    conversations,
    loading,
    sendMessage,
    markAsRead,
    broadcastTyping,
    subscribeToTyping,
    fetchProfiles,
  } = useMessages();

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showSendAnimation, setShowSendAnimation] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Search through messages content
  const searchResults = searchQuery.trim() 
    ? conversations.flatMap((c) =>
        c.messages
          .filter((m) => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
          .map((m) => ({
            message: m,
            conversation: c,
            highlight: highlightMatch(m.content, searchQuery),
          }))
      ).slice(0, 10)
    : [];

  function highlightMatch(text: string, query: string): React.ReactNode {
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;
    const before = text.slice(0, index);
    const match = text.slice(index, index + query.length);
    const after = text.slice(index + query.length);
    return (
      <>
        {before}
        <span className="bg-primary/30 text-primary font-semibold rounded px-0.5">{match}</span>
        {after}
      </>
    );
  }

  const handleSearchResultClick = (result: { message: typeof conversations[0]['messages'][0]; conversation: Conversation }) => {
    setSelectedConversation(result.conversation);
    setSearchParams({ with: result.conversation.partnerId });
    markAsRead(result.conversation.partnerId);
    setSearchQuery("");
    setIsSearchFocused(false);
  };

  // Check for conversation ID in URL
  useEffect(() => {
    const partnerId = searchParams.get("with");
    if (partnerId && conversations.length > 0) {
      const convo = conversations.find((c) => c.partnerId === partnerId);
      if (convo) {
        setSelectedConversation(convo);
        markAsRead(partnerId);
      } else {
        // New conversation - fetch profile
        fetchProfiles([partnerId]).then((profiles) => {
          const partner = profiles?.get(partnerId);
          if (partner) {
            setSelectedConversation({
              partnerId,
              partner,
              messages: [],
              lastMessage: {} as any,
              unreadCount: 0,
            });
          }
        });
      }
    }
  }, [searchParams, conversations]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedConversation?.messages]);

  // Subscribe to typing indicator
  useEffect(() => {
    if (!selectedConversation) return;
    
    const unsubscribe = subscribeToTyping(selectedConversation.partnerId, setIsTyping);
    return unsubscribe;
  }, [selectedConversation, subscribeToTyping]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);
    setSearchParams({ with: conversation.partnerId });
    markAsRead(conversation.partnerId);
  };

  const handleSendMessage = async () => {
    if (!selectedConversation || !newMessage.trim() || isSending) return;

    setIsSending(true);
    setShowSendAnimation(true);
    
    const { error } = await sendMessage(selectedConversation.partnerId, newMessage);
    
    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
    }
    
    setTimeout(() => setShowSendAnimation(false), 400);
    setIsSending(false);
  };

  const handleInputChange = (value: string) => {
    setNewMessage(value);
    
    // Broadcast typing indicator
    if (selectedConversation) {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      broadcastTyping(selectedConversation.partnerId);
    }
  };

  const formatMessageDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMMM d, yyyy");
  };

  const formatMessageTime = (dateStr: string) => {
    return format(new Date(dateStr), "h:mm a");
  };

  const filteredConversations = conversations.filter((c) =>
    c.partner?.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <motion.div
          className="flex flex-col items-center gap-6"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="relative">
            <motion.div
              className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary via-primary to-accent flex items-center justify-center shadow-2xl shadow-primary/30"
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.05, 1],
              }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <MessageCircle className="w-10 h-10 text-primary-foreground" />
            </motion.div>
            <motion.div
              className="absolute -top-2 -right-2 w-6 h-6 bg-accent rounded-full flex items-center justify-center"
              animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Sparkles className="w-3 h-3 text-accent-foreground" />
            </motion.div>
          </div>
          <div className="text-center space-y-2">
            <motion.div
              className="flex items-center gap-2 justify-center"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
              <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
            </motion.div>
            <p className="text-muted-foreground font-medium">Loading your conversations...</p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>
      
      <Navbar />
      <main className="container mx-auto px-4 pt-20 pb-4 h-screen relative z-10">
        <motion.div 
          className="flex h-[calc(100vh-6rem)] bg-card/90 backdrop-blur-2xl rounded-3xl border border-border/30 overflow-hidden shadow-2xl shadow-primary/5"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          {/* Conversations List */}
          <div
            className={`w-full md:w-80 lg:w-[360px] border-r border-border/30 flex flex-col bg-gradient-to-b from-card via-card to-card/80 ${
              selectedConversation ? "hidden md:flex" : "flex"
            }`}
          >
            {/* Header */}
            <div className="p-5 border-b border-border/30 bg-gradient-to-r from-card to-card/80">
              <div className="flex items-center gap-4 mb-5">
                <motion.div
                  className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-primary via-primary to-accent flex items-center justify-center shadow-xl shadow-primary/25"
                  whileHover={{ scale: 1.05, rotate: 5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <MessageCircle className="w-6 h-6 text-primary-foreground" />
                  <motion.div
                    className="absolute -top-1 -right-1 w-4 h-4 bg-accent rounded-full flex items-center justify-center"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Zap className="w-2.5 h-2.5 text-accent-foreground" />
                  </motion.div>
                </motion.div>
                <div>
                  <h1 className="font-display text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                    Messages
                  </h1>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <p className="text-sm text-muted-foreground">
                      {filteredConversations.length} active chat{filteredConversations.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                  className="pl-11 pr-10 py-5 bg-muted/30 border-border/30 rounded-2xl focus:ring-2 focus:ring-primary/30 focus:bg-background/80 transition-all duration-300 placeholder:text-muted-foreground/60"
                />
                <AnimatePresence>
                  {searchQuery && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.8, rotate: -90 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.8, rotate: 90 }}
                      onClick={() => {
                        setSearchQuery("");
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-muted-foreground" />
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Search Results Dropdown */}
                <AnimatePresence>
                  {isSearchFocused && searchQuery.trim() && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      className="absolute top-full left-0 right-0 mt-2 bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl overflow-hidden z-50"
                    >
                      <div className="p-2 border-b border-border/30 bg-muted/30">
                        <p className="text-xs text-muted-foreground font-medium flex items-center gap-2">
                          <FileText className="w-3 h-3" />
                          {searchResults.length > 0
                            ? `Found ${searchResults.length} message${searchResults.length !== 1 ? 's' : ''}`
                            : 'No messages found'}
                        </p>
                      </div>
                      <ScrollArea className="max-h-64">
                        {searchResults.length > 0 ? (
                          <div className="p-1">
                            {searchResults.map((result, index) => (
                              <motion.button
                                key={result.message.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.03 }}
                                onClick={() => handleSearchResultClick(result)}
                                className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-muted/60 transition-colors text-left group"
                              >
                                <Avatar className="w-8 h-8 shrink-0 ring-1 ring-border">
                                  <AvatarImage src={result.conversation.partner?.avatar_url || undefined} />
                                  <AvatarFallback className="bg-primary/10 text-xs">
                                    <User className="w-3 h-3" />
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                      {result.conversation.partner?.full_name || 'Unknown'}
                                    </p>
                                    <span className="text-[10px] text-muted-foreground shrink-0">
                                      {formatMessageTime(result.message.created_at)}
                                    </span>
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate mt-0.5 leading-relaxed">
                                    {result.message.sender_id === user?.id && (
                                      <span className="text-primary font-medium">You: </span>
                                    )}
                                    {result.highlight}
                                  </p>
                                </div>
                              </motion.button>
                            ))}
                          </div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="p-6 text-center"
                          >
                            <motion.div
                              animate={{ y: [0, -5, 0] }}
                              transition={{ duration: 2, repeat: Infinity }}
                              className="w-12 h-12 mx-auto mb-3 rounded-xl bg-muted/50 flex items-center justify-center"
                            >
                              <Search className="w-5 h-5 text-muted-foreground/50" />
                            </motion.div>
                            <p className="text-sm text-muted-foreground">
                              No messages match "<span className="font-medium text-foreground">{searchQuery}</span>"
                            </p>
                          </motion.div>
                        )}
                      </ScrollArea>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Conversations */}
            <ScrollArea className="flex-1">
              {filteredConversations.length > 0 ? (
                <div className="p-3 space-y-2">
                  {filteredConversations.map((conversation, index) => (
                    <motion.button
                      key={conversation.partnerId}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05, type: "spring", stiffness: 300 }}
                      whileHover={{ x: 6, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSelectConversation(conversation)}
                      className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 text-left group relative overflow-hidden ${
                        selectedConversation?.partnerId === conversation.partnerId
                          ? "bg-gradient-to-r from-primary/15 to-primary/5 shadow-lg shadow-primary/10 border border-primary/25"
                          : "hover:bg-gradient-to-r hover:from-muted/60 hover:to-muted/30 border border-transparent hover:border-border/30"
                      }`}
                    >
                      {/* Active indicator */}
                      {selectedConversation?.partnerId === conversation.partnerId && (
                        <motion.div
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-primary to-accent rounded-full"
                          layoutId="activeConversation"
                        />
                      )}
                      
                      <div className="relative">
                        <Avatar className="w-14 h-14 ring-2 ring-background shadow-lg">
                          <AvatarImage src={conversation.partner?.avatar_url || undefined} />
                          <AvatarFallback className="bg-gradient-to-br from-primary/30 to-accent/20 text-primary font-semibold">
                            {conversation.partner?.full_name?.charAt(0) || <User className="w-6 h-6" />}
                          </AvatarFallback>
                        </Avatar>
                        {index % 3 === 0 && <OnlineIndicator pulse={selectedConversation?.partnerId !== conversation.partnerId} />}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors text-base">
                            {conversation.partner?.full_name || "Unknown"}
                          </p>
                          <span className="text-xs text-muted-foreground font-medium bg-muted/50 px-2 py-0.5 rounded-full">
                            {conversation.lastMessage?.created_at &&
                              formatMessageTime(conversation.lastMessage.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm text-muted-foreground truncate leading-relaxed">
                            {conversation.lastMessage?.sender_id === user?.id && (
                              <span className="text-primary/80 font-medium">You: </span>
                            )}
                            {conversation.lastMessage?.content}
                          </p>
                          {conversation.unreadCount > 0 && (
                            <motion.span 
                              className="shrink-0 min-w-[24px] h-6 px-2 text-xs font-bold rounded-full bg-gradient-to-r from-primary to-accent text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/40"
                              initial={{ scale: 0, rotate: -180 }}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={{ type: "spring", stiffness: 500, damping: 15 }}
                            >
                              {conversation.unreadCount}
                            </motion.span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <motion.div 
                  className="flex flex-col items-center justify-center h-full p-8 text-center relative"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {/* Decorative elements */}
                  <FloatingElement delay={0}>
                    <Heart className="w-6 h-6 absolute -top-20 left-8" />
                  </FloatingElement>
                  <FloatingElement delay={1}>
                    <Star className="w-5 h-5 absolute top-10 right-10" />
                  </FloatingElement>
                  <FloatingElement delay={2}>
                    <MessageCircle className="w-4 h-4 absolute bottom-20 left-12" />
                  </FloatingElement>
                  
                  <motion.div
                    className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/20 via-accent/15 to-muted flex items-center justify-center mb-6 shadow-xl"
                    animate={{ 
                      y: [0, -10, 0],
                      rotate: [0, 5, -5, 0],
                    }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <MessageCircle className="w-12 h-12 text-primary/60" />
                    <motion.div
                      className="absolute -bottom-2 -right-2 w-8 h-8 bg-accent rounded-xl flex items-center justify-center shadow-lg"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Sparkles className="w-4 h-4 text-accent-foreground" />
                    </motion.div>
                  </motion.div>
                  
                  <h3 className="text-lg font-semibold text-foreground mb-2">Start a conversation</h3>
                  <p className="text-muted-foreground mb-6 text-sm max-w-[200px]">
                    Connect with tutors and begin learning together
                  </p>
                  <Button 
                    onClick={() => navigate("/find-tutors")}
                    className="rounded-2xl px-6 py-5 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/30"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Find Tutors
                  </Button>
                </motion.div>
              )}
            </ScrollArea>
          </div>

          {/* Chat Area */}
          <div
            className={`flex-1 flex flex-col bg-gradient-to-br from-background/80 via-background/60 to-primary/5 ${
              !selectedConversation ? "hidden md:flex" : "flex"
            }`}
          >
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <motion.div 
                  className="flex items-center gap-4 p-5 border-b border-border/30 bg-card/50 backdrop-blur-xl"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden rounded-xl hover:bg-muted/80"
                    onClick={() => {
                      setSelectedConversation(null);
                      setSearchParams({});
                    }}
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                  <div className="relative">
                    <Avatar className="w-12 h-12 ring-2 ring-primary/30 shadow-lg">
                      <AvatarImage src={selectedConversation.partner?.avatar_url || undefined} />
                      <AvatarFallback className="bg-gradient-to-br from-primary/30 to-accent/20 text-primary font-semibold">
                        {selectedConversation.partner?.full_name?.charAt(0) || <User className="w-5 h-5" />}
                      </AvatarFallback>
                    </Avatar>
                    <OnlineIndicator />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground text-lg">
                      {selectedConversation.partner?.full_name || "Unknown"}
                    </p>
                    <AnimatePresence mode="wait">
                      {isTyping ? (
                        <motion.div
                          key="typing"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="flex items-center gap-1.5"
                        >
                          <span className="text-xs text-primary font-medium">typing</span>
                          <div className="flex gap-0.5">
                            {[0, 1, 2].map((i) => (
                              <motion.span
                                key={i}
                                className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-primary to-accent"
                                animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
                                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                              />
                            ))}
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="online"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center gap-1.5"
                        >
                          <div className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="text-xs text-emerald-500 font-medium">Online now</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-6">
                  <div className="space-y-4 max-w-3xl mx-auto">
                    {selectedConversation.messages.map((msg, index) => {
                      const isOwn = msg.sender_id === user?.id;
                      const showDate =
                        index === 0 ||
                        formatMessageDate(msg.created_at) !==
                          formatMessageDate(selectedConversation.messages[index - 1].created_at);

                      return (
                        <div key={msg.id}>
                          {showDate && (
                            <motion.div 
                              className="flex justify-center my-8"
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                            >
                              <span className="px-5 py-2 text-xs bg-muted/60 backdrop-blur-xl rounded-full text-muted-foreground font-medium shadow-sm border border-border/30">
                                {formatMessageDate(msg.created_at)}
                              </span>
                            </motion.div>
                          )}
                          <motion.div
                            initial={{ opacity: 0, y: 20, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ 
                              type: "spring",
                              stiffness: 300,
                              damping: 20 
                            }}
                            className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                          >
                            <motion.div
                              whileHover={{ scale: 1.02, y: -2 }}
                              transition={{ type: "spring", stiffness: 400 }}
                              className={`max-w-[75%] rounded-3xl px-5 py-3.5 shadow-lg ${
                                isOwn
                                  ? "bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground rounded-br-lg shadow-primary/25"
                                  : "bg-card/90 backdrop-blur-sm border border-border/40 rounded-bl-lg shadow-muted/20"
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                              <div
                                className={`flex items-center justify-end gap-2 mt-2 ${
                                  isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
                                }`}
                              >
                                <span className="text-[10px] font-medium">
                                  {formatMessageTime(msg.created_at)}
                                </span>
                                {isOwn && (
                                  <motion.span
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: 0.2, type: "spring" }}
                                  >
                                    {msg.is_read ? (
                                      <CheckCheck className="w-4 h-4 text-accent" />
                                    ) : (
                                      <Check className="w-4 h-4" />
                                    )}
                                  </motion.span>
                                )}
                              </div>
                            </motion.div>
                          </motion.div>
                        </div>
                      );
                    })}
                    
                    {/* Typing indicator */}
                    <AnimatePresence>
                      {isTyping && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex justify-start"
                        >
                          <div className="bg-card border border-border/50 rounded-2xl rounded-bl-md shadow-sm">
                            <TypingIndicator />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <motion.div 
                  className="p-5 border-t border-border/30 bg-card/50 backdrop-blur-xl"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex gap-4 max-w-3xl mx-auto items-center">
                    <div className="flex-1 relative">
                      <Input
                        placeholder="Type your message..."
                        value={newMessage}
                        onChange={(e) => handleInputChange(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                        className="bg-muted/40 border-border/30 rounded-2xl py-6 px-5 focus:ring-2 focus:ring-primary/30 focus:bg-background/80 transition-all duration-300 shadow-sm"
                        disabled={isSending}
                      />
                      {newMessage.trim() && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground"
                        >
                          Press Enter ↵
                        </motion.div>
                      )}
                    </div>
                    <motion.div
                      whileHover={{ scale: 1.1, rotate: 5 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <Button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim() || isSending}
                        className={`h-14 w-14 rounded-2xl bg-gradient-to-br from-primary via-primary to-accent shadow-xl shadow-primary/40 hover:shadow-primary/50 transition-all duration-300 ${
                          showSendAnimation ? 'animate-send-swoosh' : ''
                        }`}
                      >
                        <Send className="w-5 h-5" />
                      </Button>
                    </motion.div>
                  </div>
                </motion.div>
              </>
            ) : (
              <motion.div 
                className="flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {/* Decorative background elements */}
                <div className="absolute inset-0 pointer-events-none">
                  <FloatingElement delay={0}>
                    <MessageCircle className="w-8 h-8 absolute top-20 left-20" />
                  </FloatingElement>
                  <FloatingElement delay={1.5}>
                    <Heart className="w-6 h-6 absolute top-32 right-32" />
                  </FloatingElement>
                  <FloatingElement delay={0.5}>
                    <Star className="w-5 h-5 absolute bottom-32 left-32" />
                  </FloatingElement>
                  <FloatingElement delay={2}>
                    <Sparkles className="w-7 h-7 absolute bottom-40 right-20" />
                  </FloatingElement>
                </div>
                
                <motion.div
                  className="relative mb-8"
                  animate={{ 
                    y: [0, -15, 0],
                    rotate: [0, 3, -3, 0],
                  }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <div className="w-32 h-32 rounded-[2rem] bg-gradient-to-br from-primary/25 via-accent/15 to-muted flex items-center justify-center shadow-2xl shadow-primary/20 border border-primary/10">
                    <MessageCircle className="w-16 h-16 text-primary" />
                  </div>
                  <motion.div
                    className="absolute -top-3 -right-3 w-10 h-10 bg-gradient-to-br from-accent to-primary rounded-2xl flex items-center justify-center shadow-lg"
                    animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.15, 1] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <Sparkles className="w-5 h-5 text-accent-foreground" />
                  </motion.div>
                  <motion.div
                    className="absolute -bottom-2 -left-2 w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                  >
                    <Zap className="w-4 h-4 text-white" />
                  </motion.div>
                </motion.div>
                
                <h2 className="text-3xl font-display font-bold bg-gradient-to-r from-foreground via-foreground to-foreground/60 bg-clip-text text-transparent mb-4">
                  Your Messages
                </h2>
                <p className="text-muted-foreground max-w-md leading-relaxed mb-8">
                  Select a conversation from the sidebar to start chatting, or discover new tutors to connect with.
                </p>
                <Button 
                  onClick={() => navigate("/find-tutors")}
                  className="rounded-2xl px-8 py-6 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-xl shadow-primary/30 text-base font-semibold"
                >
                  <Sparkles className="w-5 h-5 mr-2" />
                  Discover Tutors
                </Button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default Messages;
