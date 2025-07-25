import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import {
  AppList,
  AppSafeArea,
  AppText,
  AppView,
  AppIcon,
  ImagePickerBottomSheet,
  AppImage,
  AppFastImage,
} from '../../../res/components/commonComponents';
import ChatHeader from '../../../res/components/ChatHeader';
import { apptheme } from '../../../res/Theme/theme';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useHeaderHeight } from '@react-navigation/elements';
import { attatchmentIcon, downlaodIcon } from '../../../res/assets/Assets';
import { pick, types } from '@react-native-documents/picker';
import Utility from '../../utils/Utility';

interface Message {
  id: number;
  text: string;
  image: string;
  isSent: boolean;
  timestamp: string;
  type: string;
}

const dummyMessages: Message[] = [
  {
    id: 1,
    text: 'Hi there! How can I help you today?',
    image: '',
    isSent: false,
    timestamp: '10:30 AM',
    type: 'text',
  },
  {
    id: 2,
    text: 'I need some information about your services.',
    image: '',
    isSent: true,
    timestamp: '10:31 AM',
    type: 'text',
  },
  {
    id: 3,
    text: 'We offer a variety of services including:\n- 24/7 customer support\n- Expert consultation\n- Quick response times\n- Comprehensive solutions',
    image: '',
    type: 'text',
    isSent: false,
    timestamp: '10:32 AM',
  },
  {
    id: 5,
    text: 'That sounds great! How do I get started?',
    image: '',
    isSent: true,
    timestamp: '10:33 AM',
    type: 'text',
  },
  {
    id: 6,
    text: 'Hi there! How can I help you today?',
    image: '',
    isSent: false,
    timestamp: '10:30 AM',
    type: 'text',
  },
  {
    id: 7,
    text: 'I need some information about your services.',
    image: '',
    isSent: true,
    timestamp: '10:31 AM',
    type: 'text',
  },
  {
    id: 8,
    text: 'We offer a variety of services including:\n- 24/7 customer support\n- Expert consultation\n- Quick response times\n- Comprehensive solutions',
    image: 'https://i.pravatar.cc/150?u=a042581f4e29026704f',
    isSent: false,
    timestamp: '10:32 AM',
    type: 'image',
  },
  {
    id: 9,
    text: 'That sounds great! How do I get started?',
    image: '',
    isSent: true,
    timestamp: '10:33 AM',
    type: 'text',
  },
];

const ChatMessages = (props: any) => {
  const { name, imageUrl } = props?.route?.params?.item;
  const { navigation } = props;
  const headerHeight = useHeaderHeight();
  const [messages, setMessages] = useState<Message[]>(dummyMessages);
  const [inputText, setInputText] = useState('');
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);

  const handleImagePicked = async () => {
    const pickerResult = await pick({
      allowMultiSelection: true,
      type: [types.images, types.video],
    });
    console.log(pickerResult);
    const type = pickerResult?.[0].type?.includes('image') ? 'image' : 'video';
    const newMessage: Message = {
      id: Date.now(),
      image: pickerResult?.[0].uri,
      text: '',
      type: type,
      isSent: true,
      timestamp: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    };

    setMessages(prev => [newMessage, ...prev]);
  };
  const sendMessage = () => {
    if (inputText.trim()) {
      const newMessage: Message = {
        id: Date.now(),
        type: 'text',
        text: inputText.trim(),
        image: '',
        isSent: true,
        timestamp: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }),
      };

      setMessages(prev => [newMessage, ...prev]);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <AppView
      style={{
        ...styles.messageContainer,
        ...(item.isSent ? styles.sentMessage : styles.receivedMessage),
      }}
    >
      {item.image ? (
        <AppView style={styles.imageContainer}>
          <AppFastImage source={{ uri: item.image }} style={styles.image} />
        </AppView>
      ) : (
        <AppText
          style={
            item.isSent ? styles.sentMessageText : styles.receivedMessageText
          }
        >
          {item.text}
        </AppText>
      )}
      <AppView
        isRow
        style={{ alignItems: 'center', alignSelf: 'flex-end', marginTop: 5 }}
      >
        <AppText style={{ ...apptheme.h10, ...styles.timestamp }}>
          {item.timestamp}
        </AppText>
        {item.image && (
          <AppIcon
            onPress={() => Utility.sharedInstance.download(item)}
            source={downlaodIcon}
            iconstyle={styles.downloadIcon}
          />
        )}
      </AppView>
    </AppView>
  );

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: '#fff' }}>
      <ChatHeader
        onPressBack={() => navigation.goBack()}
        name={name}
        profileImage={imageUrl}
      />
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
        style={{ flex: 1 }}
      >
        <AppView style={styles.messagesContainer}>
          <AppList
            data={messages}
            initialNumToRender={15}
            ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
            contentContainerStyle={styles.contentContainer}
            renderItem={renderMessage}
            inverted
          />
        </AppView>

        <AppView style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={sendMessage}
            multiline
            numberOfLines={4}
          />

          <AppIcon
            source={attatchmentIcon}
            iconstyle={styles.attachmentIcon}
            onPress={() => handleImagePicked()}
          />
          <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
            <AppText style={styles.sendButtonText}>Send</AppText>
          </TouchableOpacity>
        </AppView>
      </KeyboardAvoidingView>
      <ImagePickerBottomSheet
        visible={showAttachmentPicker}
        onClose={() => setShowAttachmentPicker(false)}
        onImagePicked={handleImagePicked}
      />
    </AppSafeArea>
  );
};

export default ChatMessages;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  messagesContainer: {
    flex: 1,
    padding: 10,
  },
  contentContainer: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingBottom: 0, // Prevent extra padding at bottom
  },
  messageContainer: {
    maxWidth: '80%',
    padding: 10,
    borderRadius: 20,
  },
  imageContainer: {
    borderRadius: 10,
    //overflow: 'hidden',
  },
  image: {
    width: 150,
    height: 150,
    borderRadius: 10,
  },
  sentMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#075E54',
  },
  receivedMessage: {
    backgroundColor: '#E5E5EA',
    alignSelf: 'flex-start',
  },
  sentMessageText: {
    color: '#FFFFFF',
  },
  receivedMessageText: {
    color: '#000000',
  },
  timestamp: {
    alignSelf: 'flex-end',
    color: '#000',
    marginRight: 4,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    padding: 10,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    padding: 10,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 10,
    maxHeight: 100,
  },
  attachmentButton: {
    marginRight: 10,
  },
  downloadIcon: {
    width: 18,
    height: 18,
    marginTop: 5,
    //marginRight: 10,
  },
  attachmentIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#075E54',
    padding: 10,
    borderRadius: 20,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
