import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSession } from "@/context/auth";
import { supabase } from "@/utils/supabase";

function notify(title: string, message: string) {
  if (Platform.OS === "web") globalThis.alert(`${title}: ${message}`);
  else Alert.alert(title, message);
}
function Action({
  icon,
  label,
  onPress,
  active = false,
  disabled = false,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.action}
    >
      <View style={[styles.icon, active && styles.active]}>
        <Ionicons name={icon} size={22} color={active ? "#000" : "#fff"} />
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}
export default function VideoInteractions({
  assetId,
  title,
}: {
  assetId: string;
  title?: string | null;
}) {
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const router = useRouter();
  const client = useQueryClient();
  const likeInFlight = useRef(false);
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  useEffect(() => {
    setOpen(false);
    setBody("");
    setShareUrl("");
    setShowAuthPrompt(false);
  }, [assetId, userId]);
  const likeKey = ["video-like", userId, assetId] as const;
  const commentsKey = ["video-comments", userId, assetId] as const;
  const like = useQuery({
    queryKey: likeKey,
    enabled: Boolean(userId && assetId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_likes")
        .select("asset_id")
        .eq("asset_id", assetId)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  });
  const comments = useQuery({
    queryKey: commentsKey,
    enabled: Boolean(open && userId && assetId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("asset_comments")
        .select("id, body, user_id, created_at")
        .eq("asset_id", assetId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const toggleLike = useMutation({
    mutationFn: async (next: boolean) => {
      const result = next
        ? await supabase
            .from("asset_likes")
            .insert({ asset_id: assetId, user_id: userId })
        : await supabase
            .from("asset_likes")
            .delete()
            .eq("asset_id", assetId)
            .eq("user_id", userId);
      if (result.error) throw result.error;
      return next;
    },
    onSuccess: (next) => client.setQueryData(likeKey, next),
    onSettled: () => { likeInFlight.current = false; },
    onError: async () => {
      await client.invalidateQueries({ queryKey: likeKey });
      notify("Like failed", "Please try again.");
    },
  });
  const post = useMutation({
    mutationFn: async (message: string) => {
      const { error } = await supabase
        .from("asset_comments")
        .insert({ asset_id: assetId, user_id: userId, body: message });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      void client.invalidateQueries({ queryKey: commentsKey });
    },
    onError: () => notify("Comment failed", "Please try again."),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("asset_comments")
        .delete()
        .eq("id", id)
        .eq("asset_id", assetId)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: commentsKey });
    },
    onError: () => notify("Delete failed", "Please try again."),
  });
  const requireUser = () => {
    if (userId) return true;
    setShowAuthPrompt(true);
    return false;
  };
  const share = async () => {
    const path = `video/${encodeURIComponent(assetId)}`;
    const origin =
      Platform.OS === "web"
        ? globalThis.location.origin
        : "https://powtv.expo.app";
    const url = `${origin}/${path}`;
    try {
      if (Platform.OS !== "web")
        await Share.share({ message: `${title || "POW TV video"}\n${url}` });
      else if (navigator.share)
        await navigator.share({ title: title || "POW TV video", url });
      else if (navigator.clipboard && globalThis.isSecureContext) {
        await navigator.clipboard.writeText(url);
        notify("Link copied", "The link is ready to share.");
      } else setShareUrl(url);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setShareUrl(url);
    }
  };
  return (
    <>
      <Action
        icon={like.data ? "thumbs-up" : "thumbs-up-outline"}
        label={like.data ? "Liked" : "Like"}
        active={Boolean(like.data)}
        disabled={Boolean(userId && (like.isFetching || toggleLike.isPending))}
        onPress={() => {
          if (!requireUser()) return;
          if (like.isError) void like.refetch();
                  else if (!likeInFlight.current) { likeInFlight.current = true; toggleLike.mutate(!like.data); }
        }}
      />
      <Action
        icon="chatbubble-outline"
        label="Comments"
        onPress={() => {
          if (requireUser()) setOpen(true);
        }}
      />
      <Action
        icon="arrow-redo-outline"
        label="Share"
        onPress={() => {
          void share();
        }}
      />
      <Modal
        visible={showAuthPrompt && !userId}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAuthPrompt(false)}
      >
        <View style={[styles.overlay, styles.authOverlay]}>
          <View accessibilityViewIsModal style={[styles.sheet, styles.authCard]}>
            <Text accessibilityRole="header" style={styles.heading}>
              You’re not logged in to POW TV
            </Text>
            <Text style={styles.commentText}>
              Log in or create an account to like videos and leave comments.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowAuthPrompt(false);
                router.push("/(auth)/signup");
              }}
              style={styles.submit}
            >
              <Text style={styles.submitText}>Create an account</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setShowAuthPrompt(false);
                router.push("/(auth)/login");
              }}
              style={styles.authButton}
            >
              <Text style={styles.link}>Log in</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAuthPrompt(false)}
              style={styles.authButton}
            >
              <Text style={styles.commentText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.heading}>Comments</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close comments"
                onPress={() => setOpen(false)}
              >
                <Text style={styles.link}>Close</Text>
              </Pressable>
            </View>
            {comments.isLoading ? (
              <ActivityIndicator />
            ) : comments.isError ? (
              <Pressable
                onPress={() => {
                  void comments.refetch();
                }}
              >
                <Text style={styles.link}>
                  Could not load comments. Tap to retry.
                </Text>
              </Pressable>
            ) : (
              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
              >
                {comments.data?.length ? (
                  comments.data.map((comment) => (
                    <View key={comment.id} style={styles.comment}>
                      <View style={styles.header}>
                        <Text style={styles.author}>
                          {comment.user_id === userId
                            ? "You"
                            : `Member ${comment.user_id.slice(0, 8)}`}
                        </Text>
                        {comment.user_id === userId && (
                          <Pressable
                            disabled={remove.isPending}
                            onPress={() => remove.mutate(comment.id)}
                          >
                            <Text style={styles.link}>Delete</Text>
                          </Pressable>
                        )}
                      </View>
                      <Text style={styles.commentText}>{comment.body}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.commentText}>No comments yet.</Text>
                )}
              </ScrollView>
            )}
            <TextInput
              accessibilityLabel="Write a comment"
              placeholder="Write a comment"
              placeholderTextColor="#888"
              style={styles.input}
              value={body}
              onChangeText={setBody}
              multiline
              maxLength={1000}
            />
            <Pressable
              accessibilityRole="button"
              disabled={!body.trim() || post.isPending}
              onPress={() => {
                if (requireUser() && body.trim()) post.mutate(body.trim());
              }}
              style={[
                styles.submit,
                (!body.trim() || post.isPending) && styles.disabled,
              ]}
            >
              <Text style={styles.submitText}>
                {post.isPending ? "Posting..." : "Post"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <Modal
        visible={Boolean(shareUrl)}
        transparent
        onRequestClose={() => setShareUrl("")}
      >
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <Text style={styles.heading}>Share link</Text>
            <Text selectable style={styles.commentText}>
              {shareUrl}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShareUrl("")}
            >
              <Text style={styles.link}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  action: { minWidth: 58, minHeight: 58, alignItems: "center" },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  active: { backgroundColor: "#F5A100" },
  label: {
    marginTop: 4,
    color: "#fff",
    fontFamily: "Sora_600SemiBold",
    fontSize: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  sheet: {
    width: "100%",
    maxWidth: 600,
    maxHeight: "80%",
    backgroundColor: "#1b1b1b",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 12,
  },
  authOverlay: { justifyContent: "center", padding: 20 },
  authCard: { maxWidth: 400, borderRadius: 20 },
  authButton: { minHeight: 44, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heading: { color: "#fff", fontSize: 20, fontWeight: "700" },
  link: { color: "#F5A100", padding: 4 },
  list: { maxHeight: 300 },
  comment: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#444",
  },
  author: { color: "#ddd", fontWeight: "700" },
  commentText: { color: "#fff", marginTop: 6 },
  input: {
    color: "#fff",
    borderColor: "#666",
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    minHeight: 60,
    maxHeight: 120,
  },
  submit: {
    backgroundColor: "#F5A100",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  submitText: { color: "#000", fontWeight: "700" },
  disabled: { opacity: 0.5 },
});
