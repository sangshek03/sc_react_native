import { StyleSheet, ScrollView, FlatList } from "react-native";
import React, { useContext, useEffect } from "react";
import {
  AppSafeArea,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { t } from "i18next";
import PricePlan from "../../../res/components/PlanComponent/PricePlanComponent";
import { Logger } from "../../../res/Helper";
import NetworkManager from "../../../res/Network/NetworkManager";
import { SUBSCRIPTION_LIST } from "../../../res/Network/URL";
import useStore from "../../zustand/store";

const pricePlanItems = [
  {
    title: "Monthly",
    price: "199.00",
    timePeriod: "/monthly",
    data: ["Unlimited messages", "Priority support", "Customizable themes"],
  },
  {
    title: "Half-Yearly",
    price: "399.00",
    timePeriod: "/half-yearly",
    data: [
      "Unlimited messages",
      "Priority support",
      "Customizable themes",
      "Advance analytics",
    ],
  },
  {
    title: "Yearly",
    price: "599.00",
    timePeriod: "/yearly",
    data: [
      "Unlimited messages",
      "Priority support",
      "Customizable themes",
      "Advance analytics",
      "Exclusive content",
    ],
  },
];

const PlanScreen = () => {
  const theme = useContext(ThemeContext);
  const { setSubscriptionList, subscriptionList, clearSubscriptionList } =
    useStore();

  const _getSubscriptionList = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        `${SUBSCRIPTION_LIST}?page=1&perPage=1`,
        undefined,
        false
      );
      Logger.log("response", response);
      if (response != undefined) {
        setSubscriptionList(response?.data);
      } else {
        clearSubscriptionList();
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  useEffect(() => {
    _getSubscriptionList();
  }, []);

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
        <AppView
          style={{
            flexDirection: "row",
            paddingTop: 30,
            paddingLeft: 8,
            paddingRight: 8,
            paddingBottom: 4,
          }}
        >
          <AppText
            style={{
              ...apptheme.h20_400,
              color: theme.primaryBlack,
              marginLeft: 8,
            }}
          >
            {"Unlock"}
          </AppText>
          <AppText
            style={{
              ...apptheme.h20_600,
              color: theme.color8C,
              marginLeft: 4,
            }}
          >
            {"Premium Features"}
          </AppText>
        </AppView>
        <AppText
          style={{
            ...apptheme.h15_400,
            color: theme.color89,
            paddingLeft: 16,
            paddingRight: 16,
            paddingBottom: 8,
          }}
        >
          {t("Get access to exclusive features  and enhance your experience")}
        </AppText>
      </AppView>

      <FlatList
        data={pricePlanItems}
        keyExtractor={(item) => item.title}
        renderItem={({ item }) => <PricePlan key={item.title} {...item} />}
      />
    </AppSafeArea>
  );
};

export default PlanScreen;

const styles = StyleSheet.create({});
