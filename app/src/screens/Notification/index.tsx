import { Animated, PanResponder, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  AppSafeArea,
  AppText,
  AppView,
  AppList,
  AppFastImage,
  CommonHeader,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import Chatback from "../../../res/assets/svg/chatback.svg";
import { useNavigation } from "@react-navigation/native";
import { useContext } from "react";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ASSET_URL,
  NOTIFICATION_LIST,
  NOTIFICATION_READ,
  USER_HOME_DELETE_NOTIFICATION,
} from "../../../res/Network/URL";
import { Logger, phoneWidth } from "../../../res/Helper";
import NotificationIcon from "../../../res/assets/svg/notification.svg";
import Utility, { addQueryParamsToUrl } from "../../utils/Utility";
import { NotificationPreview } from "../../../res/components/NotificationPreview/NotificationPreview";

import { PanGestureHandler } from "react-native-gesture-handler";
import { onDeletedMessages } from "@react-native-firebase/messaging";
import { POPPINS_SEMIBOLD } from "../../../res/assets/fonts/fonts";

const Notification = () => {
  const theme = useContext(ThemeContext);
  const navigation = useNavigation();
  const [notificationList, setNotificationList] = useState<any>([]);
  const [showNotificationDetail, setNotificationDetail] = useState(false);
  const SCREEN_WIDTH = phoneWidth; // already in your code
  const SWIPE_THRESHOLD = -SCREEN_WIDTH * 0.25; // swipe 25% left to delete
  // const translateX = useSharedValue(0);
  


  useEffect(() => {
    _getNotificationList();
  }, []);

  const _getNotificationList = async () => {
    const response = await NetworkManager.networkManagerInstance?.get(
      NOTIFICATION_LIST
    );
    Logger.log("response", response);
    if (response?.code == 200) {
      setNotificationList(response?.data?.list);
    }
  };

  const _readNotification = async (item: any) => {
    const response = await NetworkManager.networkManagerInstance?.get(
      `${NOTIFICATION_READ}/${item._id}`,
      undefined,
      false
    );
    Logger.log("notification read response", response);
    if (response?.code == 200) {
      const updatedList = notificationList.map((notification: any) => {
        if (notification._id == item._id) {
          return {
            ...notification,
            readStatus: true,
          };
        }
        return notification;
      });
      setNotificationList(updatedList);
    }
  };


  const _removeAllNotification = async () =>{
    
    try{
      const param = {type:'all'}
      const response = await NetworkManager.networkManagerInstance?.delete(`${addQueryParamsToUrl(USER_HOME_DELETE_NOTIFICATION,param)}`,undefined, true);

      Logger.log("Notification Remove All", response);
      if(response !== undefined && response.code === 200){
        Utility.sharedInstance.showToast('Remove all notification successfully!');
        _clearNotificationList();
      }
    }catch (error){
      Logger.log("error", error);
    }

  }

  const _removeSingleNotification = async (item:any) =>{
    try{
      const param = {notId:item._id}
      Logger.log('Delete param id', param.notId);
      const response = await NetworkManager.networkManagerInstance?.delete(`${addQueryParamsToUrl(USER_HOME_DELETE_NOTIFICATION,param)}`,undefined, true);;

      Logger.log("Remove Single Notification", response);
      if(response !== undefined && response.code === 200){
        const newupdatedList  = notificationList.filter((ntf:any) => ntf.id !== item.id);
        Utility.sharedInstance.showToast('Remove notification successfully!');
        setNotificationList(newupdatedList);
      }
    }catch (error){
      Logger.log("error", error);
    }
  }

  const _clearNotificationList = ()=>{setNotificationList([])}

  /*const _renderItem = ({ item }: any) => {
    return (
      <TouchableOpacity
        onPress={() => {
          setNotificationDetail(true);
          _readNotification(item);
        }}
        style={{
          flexDirection: "row",
          paddingVertical: 20,
          marginHorizontal: 15,
        }}
      >
        {item.image != "" ? (
          <AppFastImage
            source={{ uri: `${ASSET_URL}${item?.image}` }}
            style={{ width: 50, height: 50, borderRadius: 100 }}
          />
        ) : (
          <AppView>
            <NotificationIcon style={{ width: 50, height: 50 }} />
          </AppView>
        )}
        <AppView
          style={{
            marginLeft: 10,
            flex: 1,
          }}
        >
          <AppText
            numberOfLines={1}
            style={{ ...apptheme.h16, color: theme.primaryBlack }}
          >
            {item?.title}
          </AppText>
          <AppText style={{ ...apptheme.h15_600, marginTop: 5 }}>
            {item?.des}
          </AppText>
        </AppView>
        <AppText
          style={{
            ...apptheme.h14_600,

            color: theme.color89,
          }}
        >
          {new Date(item.sendTime_stamp * 1000).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>
        {!item.readStatus ? (
          <AppView
            style={{
              width: 8,
              height: 8,
              backgroundColor: "red",
              borderRadius: 100,
              alignSelf: "flex-end",
              right: 10,
            }}
          />
        ) : null}
        {
          showNotificationDetail ?
            <NotificationPreview
              visible={showNotificationDetail}
              imageUri={item.image}
              onClose={() => setNotificationDetail(false)} title={item.title} message={item.des}
            /> : null
        }
      </TouchableOpacity>
    );
  };*/

  // const onGestureEvent = (event: any) => {
  //   translateX.value = event.translationX;
  // };

  // const onEnd = (item:any) => {
  //   if (translateX.value < SWIPE_THRESHOLD) {
  //     translateX.value = withTiming(-SCREEN_WIDTH, {}, () => {
  //       runOnJS(_removeSingleNotification)(item);
  //     });
  //   } else {
  //     translateX.value = withSpring(0);
  //   }
  // };

  // const animatedStyle = useAnimatedStyle(() => ({
  //   transform: [{ translateX: translateX.value }],
  // }));

  const translateX = useRef(new Animated.Value(0)).current;
    const panResponder =  useRef(PanResponder.create({
      onStartShouldSetPanResponder:()=>true,
      onMoveShouldSetPanResponder:()=>true,
      onPanResponderMove(_, gestureState) {
        if(gestureState.dx<0){
          translateX.setValue(gestureState.dx)
          
        }
      },
      onPanResponderRelease:(_, gestureState)=>{
        if(gestureState.dx < -50){
          Animated.spring(translateX,{
            toValue:-100,
            useNativeDriver:true
          }).start();
        }else{
          Animated.spring(translateX,{
            toValue:0,
            useNativeDriver:true
          }).start();
        }
      },
    })).current;

  const _renderItem = ({ item }: any) => {
    
  
    return (
            <View  {... panResponder.panHandlers}>
              <Animated.View style={{flex:1,transform:[{translateX:translateX}]}}>
          <TouchableOpacity
            onPress={() => {
              setNotificationDetail(true);
              _readNotification(item);
            }}
            style={{
              flexDirection: "row",
              paddingVertical: 20,
              marginHorizontal: 15,
            }}
          >
            {item.image != "" ? (
              <AppFastImage
                source={{ uri: `${ASSET_URL}${item?.image}` }}
                style={{ width: 50, height: 50, borderRadius: 100 }}
              />
            ) : (
              <AppView>
                <NotificationIcon style={{ width: 50, height: 50 }} />
              </AppView>
            )}
            <AppView style={{ marginLeft: 10, flex: 1 }}>
              <AppText
                numberOfLines={1}
                style={{ ...apptheme.h16, color: theme.primaryBlack }}
              >
                {item?.title}
              </AppText>
              <AppText style={{ ...apptheme.h15_600, marginTop: 5 }}>
                {item?.des}
              </AppText>
            </AppView>
            <AppText
              style={{
                ...apptheme.h14_600,
                color: theme.color89,
              }}
            >
              {new Date(item.sendTime_stamp * 1000).toLocaleString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </AppText>
            {!item.readStatus ? (
              <AppView
                style={{
                  width: 8,
                  height: 8,
                  backgroundColor: "red",
                  borderRadius: 100,
                  alignSelf: "flex-end",
                  right: 10,
                }}
              />
            ) : null}
            {showNotificationDetail ? (
              <NotificationPreview
                visible={showNotificationDetail}
                imageUri={item.image}
                onClose={() => setNotificationDetail(false)}
                title={item.title}
                message={item.des}
              />
            ) : null}
             <TouchableOpacity style={styles.deleteButton} onPress={()=> _removeSingleNotification(item)}>
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
          </TouchableOpacity>
            </Animated.View>
       </View>
    );
  };
  

  return (
    <AppSafeArea style={{ flex: 1 }}>
              <CommonHeader title={"Notifications"} isRightButtonVisible={notificationList.length != 0} onRightPress={()=>_removeAllNotification()}></CommonHeader>       

      {/* <TouchableOpacity
        activeOpacity={0.8}
        style={styles.backButton}
        onPress={() => {
          navigation.goBack();
        }}
      >
        <Chatback />
        <AppText
          style={{
            ...apptheme.h18,
            marginLeft: 20,

            color: theme.primaryBlack,
          }}
        >
          {"Notifications"}
        </AppText>
      </TouchableOpacity> */}
      <AppList
        data={notificationList}
        renderItem={_renderItem}
        ItemSeparatorComponent={() => (
          <AppView
            style={{
              height: 1,
              alignSelf: "center",
              width: phoneWidth - 50,
              backgroundColor: theme.colorF1,
            }}
          />
        )}
      />
    </AppSafeArea>
  );
};

export default Notification;

const styles = StyleSheet.create({
  backButton: {
    width: "50%",

    marginLeft: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,

    borderBottomColor: "#eee",
  },
  deleteButton:{
    width:100,
    height:'120%',
    backgroundColor:'red',
    justifyContent:'center',
    alignItems:'center',
    position:'absolute',
    right:-120,
    alignSelf:'center'
  },
  deleteButtonText:{
    color:'white',
    fontFamily:POPPINS_SEMIBOLD
  }
  
});
