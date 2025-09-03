import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image, ImageSourcePropType } from "react-native";
import { POPPINS_MEDIUM } from "../assets/fonts/fonts";
// import Icon from "react-native-vector-icons/Ionicons";

type MediaOptionProps = {
  iconName: ImageSourcePropType;
  label: string;
  color: string;
  onPress: () => void;
};

const MediaOption: React.FC<MediaOptionProps> = ({ iconName, label, color, onPress }) => (
  <TouchableOpacity style={styles.option} onPress={onPress}>
    <View style={[styles.iconWrapper, { backgroundColor: color }]}>
      {/* <View style={{ height: 30, width: 30, backgroundColor: 'red' }}></View> */}
      <Image source={iconName}
        resizeMode="contain"
      />
      {/* <Icon name={iconName} size={28} color="white" /> */}
    </View>
    <Text style={styles.label}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({


  option: {
    alignItems: "center",
  },
  iconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth:1,
    borderColor:'lightgrey',
    justifyContent: "center",
    alignItems: "center",
  },
  label: {
    marginTop: 6,
    fontSize: 12,
    color: "#000",
    fontFamily:POPPINS_MEDIUM
  },

});

export default MediaOption;
