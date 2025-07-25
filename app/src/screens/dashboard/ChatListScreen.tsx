import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import ChatListCard from '../../../res/components/ChatListCard';
import { AppList } from '../../../res/components/commonComponents';
import { RouteNames } from '../../../res/navigation/routenames';
import { useNavigation } from '@react-navigation/native';

const chats = [
  {
    id: '1',
    name: 'John Doe',
    lastMessage: 'Hey, how are you?',
    imageUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704d',
    time: '3:45 PM',
    unreadCount: 2,
  },
  {
    id: '2',
    name: 'Jane Smith',
    lastMessage: "Let's catch up tomorrow.",
    imageUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704e',
    time: '1:30 PM',
    unreadCount: 0,
  },
  {
    id: '3',
    name: 'Sam Wilson',
    lastMessage: 'See you at the meeting.',
    imageUrl: 'https://i.pravatar.cc/150?u=a042581f4e29026704f',
    time: 'Yesterday',
    unreadCount: 5,
  },
];

const ChatListScreen = (props: any) => {
  const { navigation } = props;
  const _renderItem = ({ item }: { item: any }) => {
    const { name, lastMessage, imageUrl, time, unreadCount } = item;
    return (
      <ChatListCard
        name={name}
        lastMessage={lastMessage}
        imageUrl={imageUrl}
        time={time}
        unreadCount={unreadCount}
        onPress={() =>
          navigation.navigate(RouteNames.chatmessages, { item: item })
        }
      />
    );
  };

  return (
    <View style={styles.container}>
      <AppList data={chats} renderItem={_renderItem} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});

export default ChatListScreen;
