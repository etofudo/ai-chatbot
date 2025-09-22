import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text,
  TouchableOpacity
} from 'react-native';
import { GiftedChat, Bubble, InputToolbar, Send } from 'react-native-gifted-chat';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiService from '../services/api';
import { useAuth } from '../context/AuthContext';

const ChatScreen = ({ navigation }) => {
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const { user, logout } = useAuth();

  useEffect(() => {
    // Set initial welcome message
    setMessages([
      {
        _id: 1,
        text: "Hello! I'm your AI assistant. How can I help you today?",
        createdAt: new Date(),
        user: {
          _id: 2,
          name: 'AI Assistant',
          avatar: '🤖',
        },
      },
    ]);
  }, []);

  const onSend = useCallback(async (newMessages = []) => {
    const userMessage = newMessages[0];
    
    // Add user message immediately
    setMessages(previousMessages =>
      GiftedChat.append(previousMessages, newMessages)
    );

    // Show typing indicator
    setIsTyping(true);

    try {
      // Send message to AI
      const response = await apiService.sendMessage(userMessage.text);
      
      if (response.success) {
        // Create AI response message
        const aiMessage = {
          _id: Math.round(Math.random() * 1000000),
          text: response.message,
          createdAt: new Date(),
          user: {
            _id: 2,
            name: 'AI Assistant',
            avatar: '🤖',
          },
        };

        // Add AI response
        setMessages(previousMessages =>
          GiftedChat.append(previousMessages, [aiMessage])
        );
      } else {
        // Handle error
        const errorMessage = {
          _id: Math.round(Math.random() * 1000000),
          text: `Sorry, I encountered an error: ${response.error}. Please try again.`,
          createdAt: new Date(),
          user: {
            _id: 2,
            name: 'AI Assistant',
            avatar: '🤖',
          },
        };

        setMessages(previousMessages =>
          GiftedChat.append(previousMessages, [errorMessage])
        );
      }
    } catch (error) {
      console.error('Chat error:', error);
      
      const errorMessage = {
        _id: Math.round(Math.random() * 1000000),
        text: 'Sorry, I\'m having trouble connecting. Please check your internet connection and try again.',
        createdAt: new Date(),
        user: {
          _id: 2,
          name: 'AI Assistant',
          avatar: '🤖',
        },
      };

      setMessages(previousMessages =>
        GiftedChat.append(previousMessages, [errorMessage])
      );
    } finally {
      setIsTyping(false);
    }
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: logout
        }
      ]
    );
  };

  const renderBubble = (props) => {
    return (
      <Bubble
        {...props}
        wrapperStyle={{
          right: {
            backgroundColor: '#075E54',
            marginRight: 8,
            marginVertical: 2,
          },
          left: {
            backgroundColor: '#FFFFFF',
            marginLeft: 8,
            marginVertical: 2,
            borderWidth: 1,
            borderColor: '#E5E7EB',
          },
        }}
        textStyle={{
          right: {
            color: '#FFFFFF',
          },
          left: {
            color: '#374151',
          },
        }}
        timeTextStyle={{
          right: {
            color: '#B0E5C4',
          },
          left: {
            color: '#9CA3AF',
          },
        }}
      />
    );
  };

  const renderInputToolbar = (props) => {
    return (
      <InputToolbar
        {...props}
        containerStyle={styles.inputToolbar}
        primaryStyle={styles.inputPrimary}
      />
    );
  };

  const renderSend = (props) => {
    return (
      <Send {...props}>
        <View style={styles.sendButton}>
          <Ionicons name="send" size={20} color="#075E54" />
        </View>
      </Send>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>🤖</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>AI Assistant</Text>
          <Text style={styles.headerSubtitle}>
            {isTyping ? 'typing...' : 'Online'}
          </Text>
        </View>
      </View>
      
      <View style={styles.headerRight}>
        {user?.role === 'ADMIN' && (
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('Dashboard')}
          >
            <Ionicons name="settings-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <GiftedChat
          messages={messages}
          onSend={onSend}
          user={{
            _id: 1,
            name: user?.name || 'You',
          }}
          renderBubble={renderBubble}
          renderInputToolbar={renderInputToolbar}
          renderSend={renderSend}
          isTyping={isTyping}
          placeholder="Type a message..."
          alwaysShowSend
          scrollToBottom
          infiniteScroll
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ECE5DD',
  },
  header: {
    backgroundColor: '#075E54',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#054A44',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 20,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#B0E5C4',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  chatContainer: {
    flex: 1,
    backgroundColor: '#ECE5DD',
  },
  inputToolbar: {
    backgroundColor: '#F0F0F0',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inputPrimary: {
    alignItems: 'center',
  },
  sendButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});

export default ChatScreen;