import React from "react";
import { Dimensions, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CloseIcon from "../../assets/svg/cross.svg"
import { ASSET_URL } from "../../Network/URL";
import { AppFastImage } from "../commonComponents";


interface NotificationPreviewProps {
    visible: boolean;
    title: string;
    message: string;
    imageUri: string | null;
    onClose: () => void;
}

export const NotificationPreview: React.FC<NotificationPreviewProps> = ({
    visible,
    title,
    message,
    imageUri,
    onClose }) => {

    return (
        <Modal
            animationType="fade"
            transparent
            visible={visible}
            onRequestClose={onClose}
        >


            <View style={styles.overlay}>
                <TouchableOpacity
                    style={{ backgroundColor: "transparent", marginBottom: 20, height: 40, width: 40 }}
                    activeOpacity={1}
                    onPress={onClose}
                >
                    <CloseIcon />
                </TouchableOpacity>

                <View style={styles.container}>
                    {imageUri !== undefined  && imageUri !== '' ?
                        <View>

                            
                            <AppFastImage
                                source={{ uri: `${ASSET_URL}${imageUri}` }}
                                style={styles.image}
                            />
                            </View> : null}
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.message}>{message}</Text>


                </View>
            </View>
        </Modal>
    );;
}

const { width, height } = Dimensions.get("window");



const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
    },
    container: {
        backgroundColor: 'white',
        // justifyContent: "center",
        // alignItems: "center",
        //  height:height*0.5,
        width: width * 0.8,
        borderRadius: 16,
        padding: 20,
        elevation: 10,

    },
    modal: {
        width: width * 0.7,
        backgroundColor: "#fff",

        borderRadius: 16,
        //  padding: 20,
        // elevation: 10,
    },
    title: {
        marginBottom: 10,
        marginTop: 10
    },
    message: {
        fontSize: 15,
        marginBottom: 20,
        color: "#333",
    },
    imageWrapper: {
        // flex: 1,
        // justifyContent: "center",
        // alignItems: "center",
    },
    image: {
        width: width * 0.7,
        height: width * 0.6,
        borderRadius: 12
    },
})

