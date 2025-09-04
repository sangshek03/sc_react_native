import { StyleSheet, TouchableOpacity } from 'react-native'
import React from 'react'
import { AppText, AppView } from './commonComponents';
import Chatback from '../assets/svg/chatback.svg'

interface ChatSelectionProps {
    isCopyVisible:boolean;
    onPressforwordChat?: () => void;
    onPressCopyChat?: () => void;
    onPressDeleteChat?: () => void;
    onPressBack: () => void;
}

export const ChatSelectionHeader: React.FC<ChatSelectionProps> = ({
    isCopyVisible,
    onPressCopyChat,
    onPressforwordChat,
    onPressDeleteChat,
    onPressBack
}) => {

    return (<AppView isRow style={styles.container}>
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onPressBack}>
            <Chatback />
        </TouchableOpacity>


        <AppView isRow style={{flex:1,justifyContent:'flex-end'}}>
        {/* Copy Chat Button */}
        {isCopyVisible ? <TouchableOpacity style={styles.backButton} onPress={onPressCopyChat}>
           
           <AppText style={{width:40}}>{"📋"}</AppText>
       </TouchableOpacity> : null }
        

        {/* Delete chat Button */}
        <TouchableOpacity style={styles.backButton} onPress={onPressDeleteChat}>
           
            <AppText style={{width:40}}>{"🗑"}</AppText>
        </TouchableOpacity>

        {/* Forword Button */}
        <TouchableOpacity style={styles.backButton} onPress={ ()=>onPressforwordChat}>
            
            <AppText style={{width:40}}>{"↪️"}</AppText>
        </TouchableOpacity>
        </AppView>
    </AppView>)

}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        padding: 15,
    },
    backButton: {
        marginRight: 10,
    },
    backButtonText: {
        fontSize: 24,
        fontWeight: "bold",
    },
    content: {
        flex: 1,
        alignItems: "center",
    },
    profileImage: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    nameContainer: {
        flex: 1,
    },
    name: {
        fontSize: 16,
        fontWeight: "bold",
    },
    status: {
        fontSize: 12,
        color: "#666",
    },
    circle: {
        width: 46,
        height: 46,
        borderRadius: 100,
        marginRight: 10,
        backgroundColor: "#FFE9DE",
        alignItems: "center",
        justifyContent: "center",
    },
});