import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Skeleton from 'react-native-reanimated-skeleton';
import {
  AppHeader,
  AppSafeArea,
  AppText,
  AppView,
} from '../../../res/components/commonComponents';
import { ThemeContext } from '../../../res/Theme/ThemeContext';
import useStore from '../../zustand/store';
import ChatListScreen from './ChatListScreen';
import { useNavigation } from '@react-navigation/native';

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { isLoading, setLoading } = useStore();
  const theme = useContext(ThemeContext);

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <AppHeader title={'Chat'} onBackPress={() => {}} />
      <ChatListScreen navigation={navigation} />
    </AppSafeArea>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
