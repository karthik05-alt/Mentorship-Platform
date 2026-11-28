import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/PageHeader";
import { initials } from "@/utils/format";
import {
  Send,
  MessageSquare,
  Loader2,
  UserCheck,
  Search,
  Reply,
  X,
  CalendarPlus,
  Check,
  CheckCheck
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getSocket } from "@/lib/socket";
import {
  getStudentMessages,
  getStudentMentorship,
  type ConversationData
} from "@/services/studentDashboardService";
import { sendUnifiedMessage, markConversationRead } from "@/services/communicationService";

export const Route = createFileRoute("/student/messages")({
  head: () => ({
    meta: [
      { title: "Messages — CareerBridge" },
      {
        name: "description",
        content: "Direct, database-backed communication with your assigned mentor.",
      },
      {
        property: "og:title",
        content: "Messages — CareerBridge",
      },
      {
        property: "og:description",
        content: "Live mentorship conversations with your assigned mentor.",
      },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const [draft, setDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ id: string; text: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    data: conversations = [],
    isLoading: loadingConvos
  } = useQuery<ConversationData[]>({
    queryKey: ["student-messages", studentId],
    queryFn: () => getStudentMessages(studentId),
    enabled: !!studentId,
    refetchInterval: 3000
  });

  const {
    data: mentorship,
    isLoading: loadingMentorship
  } = useQuery({
    queryKey: ["student-mentorship", studentId],
    queryFn: () => getStudentMentorship(studentId),
    enabled: !!studentId,
  });

  const isMentorActive = mentorship?.status === "ACTIVE" && mentorship?.mentor;
  const activeConvo = conversations.length > 0 ? conversations[0] : null;
  const mentor = mentorship?.mentor;

  // Socket.IO real-time subscription
  useEffect(() => {
    if (!studentId || !mentor?.id) return;
    const socket = getSocket();

    socket.emit("register_user", { userId: user?.id });
    const convoRoom = `conversation_${studentId}_${mentor.id}`;
    socket.emit("join_conversation", { conversationId: convoRoom });

    const handleNewMessage = () => {
      queryClient.invalidateQueries({ queryKey: ["student-messages", studentId] });
      // Automatically mark as read if conversation is active
      if (mentor?.id && studentId) {
        markConversationRead(Number(studentId), Number(mentor.id), "STUDENT").catch(() => {});
      }
    };

    socket.on("new_message", handleNewMessage);
    socket.on("messages_marked_read", () => {
      queryClient.invalidateQueries({ queryKey: ["student-messages", studentId] });
    });

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.emit("leave_conversation", { conversationId: convoRoom });
    };
  }, [studentId, mentor?.id, user?.id, queryClient]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConvo?.messages]);

  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!mentor?.id) throw new Error("Mentor ID not found");
      return sendUnifiedMessage({
        student_id: Number(studentId),
        mentor_id: Number(mentor.id),
        sender_type: "STUDENT",
        sender_id: user?.id,
        message: text,
        reply_to_id: replyingTo ? Number(replyingTo.id) : null
      });
    },
    onSuccess: () => {
      setDraft("");
      setReplyingTo(null);
      queryClient.invalidateQueries({ queryKey: ["student-messages", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to send message");
    }
  });

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draft.trim() || sendMutation.isPending) return;
    sendMutation.mutate(draft.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (loadingConvos || loadingMentorship) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading your conversations from database...</span>
      </div>
    );
  }

  if (!isMentorActive || !mentor) {
    return (
      <div className="space-y-6">
        <PageHeader title="Messages" description="Direct communication with your mentor." />
        <Card className="surface-card max-w-xl">
          <CardContent className="py-12 text-center">
            <UserCheck className="mx-auto size-10 text-muted-foreground/50 mb-3" />
            <h4 className="font-semibold text-foreground">No active mentor assigned</h4>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Direct messaging will be enabled once your administrator approves and activates your mentor assignment.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Filter messages by search query if any
  const displayedMessages = (activeConvo?.messages || []).filter((m) => {
    if (!searchQuery.trim()) return true;
    return m.text.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <>
      <PageHeader
        title="Messages"
        description={`Direct real-time communication with your assigned mentor, ${mentor.name}.`}
        action={
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link to="/student/sessions">
              <CalendarPlus className="size-3.5" /> Schedule Session
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[300px_1fr] mt-6">
        {/* Mentor Info Sidebar */}
        <Card className="surface-card h-fit border shadow-xs">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-accent/30 border border-primary/20">
              <Avatar className="size-11 border border-primary/30">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {initials(mentor.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate text-foreground">{mentor.name}</p>
                <p className="text-xs text-muted-foreground truncate">{mentor.jobTitle}</p>
                <p className="text-[11px] text-muted-foreground/80 truncate">{mentor.company}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-border text-xs text-muted-foreground space-y-2">
              <div className="flex justify-between">
                <span>Domain:</span>
                <span className="font-medium text-foreground">{mentor.domain}</span>
              </div>
              {mentor.experience ? (
                <div className="flex justify-between">
                  <span>Experience:</span>
                  <span className="font-medium text-foreground">{mentor.experience} yrs</span>
                </div>
              ) : null}
              <div className="flex justify-between items-center">
                <span>Status:</span>
                <Badge variant="outline" className="text-[10px] text-primary border-primary/30 bg-primary/5">
                  Active Mentor
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Encrypted in MySQL:</span>
                <span className="text-[10px] text-emerald-600 font-medium">Yes</span>
              </div>
            </div>

            <div className="pt-3 border-t">
              <Button asChild size="sm" variant="secondary" className="w-full text-xs gap-1.5">
                <Link to="/student/sessions">
                  <CalendarPlus className="size-3.5" /> Propose a Session
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Chat Box */}
        <Card className="surface-card flex flex-col min-h-[550px] h-[72vh] border shadow-xs">
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3.5 bg-muted/20">
            <div className="flex items-center gap-3">
              <Avatar className="size-9">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                  {initials(mentor.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-semibold text-foreground">{mentor.name}</p>
                <p className="text-xs text-muted-foreground">{mentor.company} · Verified Mentor</p>
              </div>
            </div>

            {/* Search messages in conversation */}
            <div className="relative w-48 sm:w-60">
              <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8 text-xs bg-background"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4 bg-background/50">
            {displayedMessages.length > 0 ? (
              displayedMessages.map((m) => {
                const isMe = m.from === "me";
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "group relative max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs transition-all",
                      isMe
                        ? "ml-auto bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm"
                    )}
                  >
                    {/* Reply quote preview if message was a reply */}
                    {(m as any).replyTo && (
                      <div className={cn(
                        "mb-1.5 rounded-lg px-2.5 py-1 text-xs border-l-2 bg-black/10 text-foreground/80 truncate",
                        isMe ? "border-primary-foreground/50 text-primary-foreground/90" : "border-primary"
                      )}>
                        <span className="font-semibold text-[10px] block opacity-80">Replying to:</span>
                        {(m as any).replyTo.text}
                      </div>
                    )}

                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>

                    <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px]">
                      <span className={isMe ? "text-primary-foreground/75" : "text-muted-foreground"}>
                        {m.at}
                      </span>
                      {isMe && (
                        m.isRead ? (
                          <CheckCheck className="size-3 text-emerald-300" title="Read by mentor" />
                        ) : (
                          <Check className="size-3 text-primary-foreground/70" title="Delivered to MySQL" />
                        )
                      )}
                    </div>

                    {/* Quick Reply Button */}
                    <button
                      onClick={() => setReplyingTo({ id: m.id, text: m.text })}
                      className="absolute -top-2 right-2 hidden group-hover:flex items-center gap-1 bg-background border text-foreground text-[10px] px-1.5 py-0.5 rounded-full shadow-xs"
                      title="Reply to message"
                    >
                      <Reply className="size-2.5" /> Reply
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="flex h-full min-h-[250px] items-center justify-center text-center p-6">
                <div>
                  <MessageSquare className="mx-auto size-10 text-muted-foreground/40 mb-2" />
                  <p className="text-sm font-semibold text-foreground">
                    {searchQuery ? "No matching messages found." : "No messages yet."}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                    {searchQuery
                      ? "Try searching for a different keyword."
                      : `Start a conversation with ${mentor.name} below. Press Enter to send, Shift+Enter for new line.`}
                  </p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Reply Context Banner */}
          {replyingTo && (
            <div className="flex items-center justify-between border-t bg-accent/20 px-4 py-2 text-xs">
              <div className="flex items-center gap-2 truncate">
                <Reply className="size-3.5 text-primary shrink-0" />
                <span className="font-medium text-foreground">Replying:</span>
                <span className="text-muted-foreground truncate">{replyingTo.text}</span>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="text-muted-foreground hover:text-foreground shrink-0 ml-2"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* Message Input Form */}
          <form className="border-t border-border p-3 bg-card" onSubmit={handleSend}>
            <div className="flex gap-2 items-end">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Write to ${mentor.name}... (Press Enter to send)`}
                className="min-h-[44px] max-h-32 text-sm resize-none bg-background py-2.5"
                disabled={sendMutation.isPending}
                rows={1}
              />
              <Button
                type="submit"
                disabled={sendMutation.isPending || !draft.trim()}
                className="shrink-0 h-10 px-4"
              >
                {sendMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <>
                    <Send className="mr-1.5 size-4" /> Send
                  </>
                )}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1.5 px-1">
              Press <strong>Enter</strong> to send, <strong>Shift + Enter</strong> for a new line. Messages are saved directly to MySQL.
            </p>
          </form>
        </Card>
      </div>
    </>
  );
}

export default MessagesPage;