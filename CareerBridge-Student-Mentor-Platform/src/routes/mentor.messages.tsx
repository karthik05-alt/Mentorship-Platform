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
import { initials, formatDate } from "@/utils/format";
import {
  Send,
  Loader2,
  MessageSquare,
  AlertCircle,
  RefreshCw,
  UserCheck,
  Search,
  Reply,
  X,
  CalendarPlus,
  Check,
  CheckCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getSocket } from "@/lib/socket";
import {
  fetchMentorMessages,
  type MentorMessageItem
} from "@/services/mentorDashboardService";
import { sendUnifiedMessage, markConversationRead } from "@/services/communicationService";

export const Route = createFileRoute("/mentor/messages")({
  head: () => ({
    meta: [
      { title: "Mentor Messages — CareerBridge" },
      { name: "description", content: "Conversations with the students you mentor." },
      { property: "og:title", content: "Mentor Messages — CareerBridge" },
      { property: "og:description", content: "Chat with your mentees in real time." },
    ],
  }),
  component: MentorMessages,
});

function MentorMessages() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const backendMentorId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const [activeStudentId, setActiveStudentId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ id: string; text: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch real messages & mentees from MySQL
  const {
    data,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ["mentor-messages", backendMentorId],
    queryFn: () => fetchMentorMessages(backendMentorId),
    enabled: !!backendMentorId,
    refetchInterval: 3000
  });

  const mentees = data?.mentees || [];
  const messages = data?.messages || [];

  // Automatically select the first student if none selected
  useEffect(() => {
    if (!activeStudentId && mentees.length > 0) {
      setActiveStudentId(mentees[0].student_id);
    }
  }, [mentees, activeStudentId]);

  const activeStudent = mentees.find((m: any) => m.student_id === activeStudentId) || mentees[0] || null;

  // Filter messages for current active student
  const currentThread: MentorMessageItem[] = activeStudent
    ? messages.filter((m: MentorMessageItem) => m.student_id === activeStudent.student_id)
    : [];

  // Socket.IO real-time subscription
  useEffect(() => {
    if (!backendMentorId || !activeStudentId) return;
    const socket = getSocket();

    socket.emit("register_user", { userId: user?.id });
    const convoRoom = `conversation_${activeStudentId}_${backendMentorId}`;
    socket.emit("join_conversation", { conversationId: convoRoom });

    const handleNewMessage = () => {
      queryClient.invalidateQueries({ queryKey: ["mentor-messages"] });
      // Mark as read when active
      if (activeStudentId && backendMentorId) {
        markConversationRead(Number(activeStudentId), Number(backendMentorId), "MENTOR").catch(() => {});
      }
    };

    socket.on("new_message", handleNewMessage);
    socket.on("messages_marked_read", () => {
      queryClient.invalidateQueries({ queryKey: ["mentor-messages"] });
    });

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.emit("leave_conversation", { conversationId: convoRoom });
    };
  }, [backendMentorId, activeStudentId, user?.id, queryClient]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentThread.length]);

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!activeStudent || !text.trim()) return;
      return sendUnifiedMessage({
        student_id: activeStudent.student_id,
        mentor_id: Number(backendMentorId),
        sender_type: "MENTOR",
        sender_id: user?.id,
        message: text.trim(),
        reply_to_id: replyingTo ? Number(replyingTo.id) : null
      });
    },
    onSuccess: () => {
      setDraft("");
      setReplyingTo(null);
      queryClient.invalidateQueries({ queryKey: ["mentor-messages"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-dashboard"] });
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

  // Filter messages by search query if any
  const displayedMessages = currentThread.filter((m) => {
    if (!searchQuery.trim()) return true;
    return m.message.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <>
      <PageHeader
        title="Messages"
        description="Direct communication with your actively paired mentees persisted in MySQL."
        action={
          activeStudent ? (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link to="/mentor/sessions">
                <CalendarPlus className="size-3.5" /> Schedule Mentoring Session
              </Link>
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground gap-2">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading conversations...</span>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-card my-6">
          <AlertCircle className="size-10 text-destructive mb-2" />
          <h3 className="font-semibold">Unable to load messages</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
          <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-4 gap-1.5">
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      ) : mentees.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[300px_1fr] mt-6">
          {/* Left: Assigned Mentees List */}
          <Card className="surface-card border shadow-xs h-fit">
            <div className="p-3 border-b text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
              <span>Assigned Mentees</span>
              <Badge variant="secondary" className="text-[10px]">{mentees.length}</Badge>
            </div>
            <CardContent className="p-2 space-y-1">
              {mentees.map((s: any) => {
                const unreadForStudent = messages.filter(
                  (m: MentorMessageItem) => m.student_id === s.student_id && m.sender_type === "STUDENT" && !m.is_read
                ).length;

                return (
                  <button
                    key={s.student_id}
                    onClick={() => setActiveStudentId(s.student_id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors",
                      activeStudent?.student_id === s.student_id
                        ? "bg-primary/10 border border-primary/20 text-foreground"
                        : "hover:bg-muted/50 border border-transparent"
                    )}
                  >
                    <Avatar className="size-9 border border-primary/20">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {initials(s.student_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm font-semibold text-foreground">{s.student_name}</p>
                        {unreadForStudent > 0 && (
                          <Badge className="size-5 rounded-full p-0 flex items-center justify-center text-[10px] bg-primary">
                            {unreadForStudent}
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{s.careerGoal || "Mentee"}</p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Right: Message Thread */}
          {activeStudent ? (
            <Card className="surface-card flex flex-col border shadow-xs min-h-[550px] h-[72vh]">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3.5 bg-muted/20">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 border border-primary/20">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {initials(activeStudent.student_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{activeStudent.student_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {activeStudent.careerGoal || "Mentee"}{activeStudent.college ? ` · ${activeStudent.college}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Search input */}
                  <div className="relative w-44 sm:w-56">
                    <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search chat..."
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

                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground bg-background px-2.5 py-1.5 rounded-md border">
                    <UserCheck className="size-3.5 text-primary" /> Active Mentee
                  </div>
                </div>
              </div>

              {/* Chat history */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4 bg-background/50">
                {displayedMessages.length > 0 ? (
                  displayedMessages.map((m) => {
                    const isMe = m.sender_type === "MENTOR";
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
                        {/* Reply quote preview if present */}
                        {(m as any).reply_to_id && (
                          <div className={cn(
                            "mb-1.5 rounded-lg px-2.5 py-1 text-xs border-l-2 bg-black/10 text-foreground/80 truncate",
                            isMe ? "border-primary-foreground/50 text-primary-foreground/90" : "border-primary"
                          )}>
                            <span className="font-semibold text-[10px] block opacity-80">Replying to previous message:</span>
                            {(m as any).reply_preview || "Referenced message"}
                          </div>
                        )}

                        <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>

                        <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px]">
                          <span className={isMe ? "text-primary-foreground/75" : "text-muted-foreground"}>
                            {formatDate(m.created_at)}
                          </span>
                          {isMe && (
                            m.is_read ? (
                              <CheckCheck className="size-3 text-emerald-300" title="Read by student" />
                            ) : (
                              <Check className="size-3 text-primary-foreground/70" title="Delivered to MySQL" />
                            )
                          )}
                        </div>

                        {/* Quick Reply Button */}
                        <button
                          onClick={() => setReplyingTo({ id: String(m.id), text: m.message })}
                          className="absolute -top-2 right-2 hidden group-hover:flex items-center gap-1 bg-background border text-foreground text-[10px] px-1.5 py-0.5 rounded-full shadow-xs"
                          title="Reply to message"
                        >
                          <Reply className="size-2.5" /> Reply
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center p-8 text-muted-foreground">
                    <MessageSquare className="size-10 mb-2 text-muted-foreground/40" />
                    <p className="text-sm font-medium">
                      {searchQuery ? "No matching messages found." : `No messages with ${activeStudent.student_name} yet`}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Send a message below to start guiding your student. Press Enter to send.
                    </p>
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
                    placeholder={`Write to ${activeStudent.student_name}... (Press Enter to send)`}
                    className="min-h-[44px] max-h-32 text-sm resize-none bg-background py-2.5"
                    disabled={sendMutation.isPending}
                    rows={1}
                  />
                  <Button
                    type="submit"
                    disabled={sendMutation.isPending || !draft.trim()}
                    className="shrink-0 h-10 px-4 gap-1.5"
                  >
                    {sendMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="size-4" /> Send
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1.5 px-1">
                  Press <strong>Enter</strong> to send, <strong>Shift + Enter</strong> for a new line. Messages are saved directly to MySQL.
                </p>
              </form>
            </Card>
          ) : (
            <div className="flex items-center justify-center border rounded-xl p-8 text-muted-foreground">
              Select a mentee to view conversation.
            </div>
          )}
        </div>
      ) : (
        <div className="text-center p-12 text-muted-foreground border border-dashed rounded-2xl bg-card my-6">
          <MessageSquare className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-semibold text-foreground text-base">No active mentees to message</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Once you accept student mentorship requests, you can exchange messages with your mentees here.
          </p>
        </div>
      )}
    </>
  );
}

export default MentorMessages;
