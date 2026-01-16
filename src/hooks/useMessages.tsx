import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { RealtimeChannel } from "@supabase/supabase-js";

export interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Profile {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
}

export interface Conversation {
  partnerId: string;
  partner: Profile | null;
  messages: Message[];
  lastMessage: Message;
  unreadCount: number;
}

export const useMessages = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [loading, setLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  const fetchProfiles = async (userIds: string[]) => {
    if (userIds.length === 0) return;
    
    const { data } = await supabase
      .from("profiles")
      .select("user_id, full_name, avatar_url")
      .in("user_id", userIds);
    
    if (data) {
      const newProfiles = new Map(profiles);
      data.forEach((p) => newProfiles.set(p.user_id, p));
      setProfiles(newProfiles);
      return newProfiles;
    }
    return profiles;
  };

  const fetchMessages = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: true });

    if (data) {
      setMessages(data as Message[]);
      
      // Group messages by conversation partner
      const convosMap = new Map<string, Message[]>();
      const userIds = new Set<string>();
      
      data.forEach((msg: Message) => {
        const partnerId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        userIds.add(partnerId);
        
        if (!convosMap.has(partnerId)) {
          convosMap.set(partnerId, []);
        }
        convosMap.get(partnerId)!.push(msg);
      });
      
      // Fetch profiles for all partners
      const profilesData = await fetchProfiles(Array.from(userIds));
      
      // Build conversations array
      const convos: Conversation[] = [];
      convosMap.forEach((msgs, partnerId) => {
        const lastMessage = msgs[msgs.length - 1];
        const unreadCount = msgs.filter(
          (m) => m.sender_id === partnerId && !m.is_read
        ).length;
        
        convos.push({
          partnerId,
          partner: profilesData?.get(partnerId) || null,
          messages: msgs,
          lastMessage,
          unreadCount,
        });
      });
      
      // Sort by last message time (newest first)
      convos.sort((a, b) => 
        new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
      );
      
      setConversations(convos);
    }
    setLoading(false);
  }, [user]);

  const sendMessage = async (receiverId: string, content: string) => {
    if (!user || !content.trim()) return { error: "Invalid message" };

    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      receiver_id: receiverId,
      content: content.trim(),
    });

    return { error: error?.message };
  };

  const markAsRead = async (senderId: string) => {
    if (!user) return;
    
    await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("sender_id", senderId)
      .eq("receiver_id", user.id)
      .eq("is_read", false);
  };

  const getUnreadCount = () => {
    return messages.filter(
      (m) => m.receiver_id === user?.id && !m.is_read
    ).length;
  };

  // Real-time subscription
  useEffect(() => {
    if (!user) return;

    fetchMessages();

    const channel: RealtimeChannel = supabase
      .channel("messages-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${user.id}`,
        },
        () => fetchMessages()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `receiver_id=eq.${user.id}`,
        },
        () => fetchMessages()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchMessages]);

  // Broadcast typing indicator
  const broadcastTyping = useCallback(async (receiverId: string) => {
    if (!user) return;
    
    const channel = supabase.channel(`typing-${receiverId}`);
    await channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: user.id },
    });
  }, [user]);

  // Subscribe to typing indicators for a specific conversation
  const subscribeToTyping = useCallback((partnerId: string, onTyping: (isTyping: boolean) => void) => {
    if (!user) return () => {};

    const channel = supabase
      .channel(`typing-${user.id}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === partnerId) {
          setTypingUsers((prev) => new Set(prev).add(partnerId));
          onTyping(true);
          
          // Clear typing indicator after 3 seconds
          setTimeout(() => {
            setTypingUsers((prev) => {
              const next = new Set(prev);
              next.delete(partnerId);
              return next;
            });
            onTyping(false);
          }, 3000);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    messages,
    conversations,
    profiles,
    loading,
    typingUsers,
    fetchMessages,
    sendMessage,
    markAsRead,
    getUnreadCount,
    broadcastTyping,
    subscribeToTyping,
    fetchProfiles,
  };
};
