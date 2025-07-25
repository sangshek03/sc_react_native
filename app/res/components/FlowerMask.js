import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import ProfileHolder from '../assets/svg/profileholder.svg';
const FlowerMask = ({ imageUri }) => {
  return (
    <MaskedView
      style={styles.container}
      maskElement={
        <View style={styles.maskWrapper}>
          <ProfileHolder />
        </View>
      }
    >
      <Image source={{ uri: imageUri }} style={styles.image} />
    </MaskedView>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 114,
    height: 114,
  },
  maskWrapper: {
    backgroundColor: 'transparent',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 114,
    height: 114,
  },
});

export default FlowerMask;
