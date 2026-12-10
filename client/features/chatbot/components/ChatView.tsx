import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, ChipGroup, ErrorBanner } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { ChatMessage, ChatSession } from '@/types/wellness';
import { colors, radius, spacing } from '@/utils/theme';

const NEW_CHAT = '__new__';

export function ChatView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>(NEW_CHAT);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const { busy, error, run, fail } = useSubmit();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const loadSessions = useCallback(async () => {
    const { sessions: list } = await api.listChatSessions();
    setSessions(list);
    return list;
  }, []);

  useEffect(() => {
    loadSessions().catch((e) => fail(e instanceof Error ? e.message : 'Could not load chats.'));
  }, [loadSessions, fail]);

  const openSession = async (id: string) => {
    setActiveId(id);
    if (id === NEW_CHAT) return setMessages([]);
    try {
      setMessages((await api.getChatMessages(id)).messages);
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Could not load this chat.');
    }
  };

  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    void run(async () => {
      const res = await api.sendChatMessage({ sessionId: activeId === NEW_CHAT ? undefined : activeId, message: text });
      setActiveId(res.session.id);
      setMessages((m) => [...m, res.userMessage, res.assistantMessage]);
      await loadSessions();
    });
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={styles.sessions}>
        <ChipGroup
          options={[{ id: NEW_CHAT, label: '+ New chat' }, ...sessions.slice(0, 4).map((s) => ({ id: s.id, label: s.title.slice(0, 24) }))]}
          value={activeId}
          onChange={(id) => void openSession(id)}
        />
      </View>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <Text style={styles.empty}>Ask about your routine, sleep, meals or movement. I can't diagnose conditions or advise on medication.</Text>
        }
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'user' ? styles.user : styles.bot]}>
            <Text style={{ color: item.role === 'user' ? colors.primaryText : colors.text, fontSize: 15, lineHeight: 21 }}>{item.content}</Text>
            {item.role === 'assistant' && item.citations.length > 0 ? (
              <Text style={styles.meta}>Sources: {item.citations.map((c) => `${c.title} (${c.organization})`).join('; ')}</Text>
            ) : null}
            {item.role === 'assistant' && item.safetyNotice ? <Text style={styles.meta}>{item.safetyNotice}</Text> : null}
          </View>
        )}
      />
      <View style={{ paddingHorizontal: spacing.lg }}>
        <ErrorBanner message={error} />
      </View>
      <View style={styles.composer}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Ask Bango Bie…"
          placeholderTextColor="#8A8F8B"
          multiline
          style={styles.input}
          maxLength={1000}
        />
        <Button title="Send" onPress={send} loading={busy} disabled={!draft.trim()} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  sessions: { padding: spacing.lg, paddingBottom: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  bubble: { maxWidth: '88%', borderRadius: radius.lg, padding: spacing.md, gap: 6 },
  user: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  bot: { alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  meta: { fontSize: 11, color: colors.muted },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  input: { flex: 1, maxHeight: 110, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 10, fontSize: 16, color: colors.text },
});
