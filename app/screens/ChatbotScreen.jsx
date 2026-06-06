import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import TypingIndicator from '../../components/TypingIndicator';
import { sendMessage, formatTimestamp } from '../../services/chatbot';
import { DEMO_DATA } from '../../constants/demoData';
import { colors, fontSizes, fontWeights, spacing, borderRadius } from '../../constants/theme';

let _msgId = 0;
const nextId = () => String(++_msgId);

const WELCOME = {
  id: nextId(),
  role: 'bot',
  text: '👋 Hey Rashid! Your pH is sitting at 6.2 — right in the sweet spot for Thai Chili 🌶️',
  timestamp: new Date().toISOString(),
};

const BotAvatar = () => (
  <View style={avatarStyles.circle}>
    <Text style={avatarStyles.emoji}>🌿</Text>
  </View>
);

const avatarStyles = StyleSheet.create({
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '22',
    borderWidth: 1.5,
    borderColor: colors.primary + '44',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
    marginBottom: 2,
  },
  emoji: { fontSize: 16 },
});

const MessageBubble = ({ message }) => {
  const isBot = message.role === 'bot';
  return (
    <View style={[bubbleStyles.row, isBot ? bubbleStyles.rowBot : bubbleStyles.rowUser]}>
      {isBot && <BotAvatar />}
      <View style={[bubbleStyles.bubble, isBot ? bubbleStyles.bubbleBot : bubbleStyles.bubbleUser]}>
        <Text style={[bubbleStyles.text, isBot ? bubbleStyles.textBot : bubbleStyles.textUser]}>
          {message.text}
        </Text>
        <Text style={bubbleStyles.time}>{formatTimestamp(message.timestamp)}</Text>
      </View>
    </View>
  );
};

const bubbleStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  rowBot: { justifyContent: 'flex-start' },
  rowUser: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '78%',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  bubbleBot: {
    backgroundColor: colors.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  text: { fontSize: fontSizes.sm, lineHeight: 20 },
  textBot: { color: colors.textPrimary },
  textUser: { color: '#fff', fontWeight: fontWeights.medium },
  time: {
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
});

const ChatbotScreen = () => {
  const [messages, setMessages] = useState([WELCOME]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const listRef = useRef(null);
  const sendScale = useSharedValue(1);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  useEffect(scrollToBottom, [messages, isTyping]);

  const sendBtnStyle = useAnimatedStyle(() => ({ transform: [{ scale: sendScale.value }] }));

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || isTyping) return;

    sendScale.value = withSpring(0.88, { damping: 8 }, () => { sendScale.value = withSpring(1); });

    const userMsg = { id: nextId(), role: 'user', text, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    Keyboard.dismiss();
    setIsTyping(true);

    try {
      const history = messages.concat(userMsg);
      const responseText = await sendMessage(text, history);
      setMessages((prev) => [...prev, { id: nextId(), role: 'bot', text: responseText, timestamp: new Date().toISOString() }]);
    } catch {
      setMessages((prev) => [...prev, {
        id: nextId(),
        role: 'bot',
        text: '⚠️ AI service not configured yet. See services/chatbot.js to connect your API.',
        timestamp: new Date().toISOString(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const canSend = inputText.trim().length > 0 && !isTyping;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <BotAvatar />
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>HydroBot</Text>
          <Text style={styles.headerOnline}>● Online</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          onContentSizeChange={scrollToBottom}
        />

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Ask HydroBot anything…"
            placeholderTextColor={colors.textSecondary}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit={false}
            selectionColor={colors.primary}
            editable={!isTyping}
          />
          <Animated.View style={sendBtnStyle}>
            <TouchableOpacity
              style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!canSend}
              activeOpacity={0.8}
            >
              <Text style={styles.sendIcon}>➤</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerText: { marginLeft: spacing.xs },
  headerTitle: {
    fontSize: fontSizes.md,
    fontWeight: fontWeights.bold,
    color: colors.textPrimary,
  },
  headerOnline: {
    fontSize: fontSizes.xs,
    color: colors.primary,
    fontWeight: fontWeights.medium,
  },
  flex: { flex: 1 },
  list: { paddingTop: spacing.sm, paddingBottom: spacing.sm },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
    fontSize: fontSizes.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    maxHeight: 100,
  },
  sendBtn: {
    backgroundColor: colors.primary,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: colors.border },
  sendIcon: { color: '#fff', fontSize: fontSizes.md, fontWeight: fontWeights.bold },
});

export default ChatbotScreen;
