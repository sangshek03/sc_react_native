import {StyleSheet,ScrollView, FlatList } from "react-native";
import React, { useContext } from "react";
import { AppSafeArea, AppText, AppView} from "../../../res/components/commonComponents";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { t } from "i18next";
import PricePlan from "../../../res/components/PlanComponent/PricePlanComponent";


const pricePlanItems = [
  {
      title: 'Monthly',
      price: '199.00',
      timePeriod: '/monthly',
      data: ['Unlimited messages', 'Priority support', 'Customizable themes']
  },
  {
      title: 'Half-Yearly',
      price: '399.00',
      timePeriod: '/half-yearly',
      data: ['Unlimited messages', 'Priority support', 'Customizable themes', 'Advance analytics']
  },
  {
      title: 'Yearly',
      price: '599.00',
      timePeriod: '/yearly',
      data: ['Unlimited messages', 'Priority support', 'Customizable themes', 'Advance analytics', 'Exclusive content']
  },

]

const PlanScreen = () => {
  const theme = useContext(ThemeContext);
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
       <AppText
        style={{
          ...apptheme.h18,
          color: theme.primaryBlack,
          textAlign: "center",
          marginTop: 20,
        }}
      >
        {t("Pick Your Plan")}
      </AppText>
      <AppView>
          <AppView style={{flexDirection:'row',paddingTop:30,paddingLeft:8,paddingRight:8,paddingBottom:4}}>
            <AppText style={{
              ...apptheme.h20_400,
              color: '#190C2F',
              marginLeft:8
            }}>
              {'Unlock'}
            </AppText>
            <AppText style={{
              ...apptheme.h20_600,
              color: '#5A3E8C',
             marginLeft:4
            }}>
              {'Premium Features'}
            </AppText>
          </AppView>
          <AppText style={{
              ...apptheme.h15_400,
              color: '#746789',
            paddingLeft:16,
            paddingRight:16,
            paddingBottom:8,
            }}>
              {t('Get access to exclusive features  and enhance your experience')}
            </AppText>
            </AppView>

            <FlatList 
            data={pricePlanItems}
            keyExtractor={(item)=>item.price}
            renderItem={({item,index})=> <PricePlan
              key={item.title}
              {...item}
            />}/>

    </AppSafeArea>
  );
};

export default PlanScreen;

const styles = StyleSheet.create({});
