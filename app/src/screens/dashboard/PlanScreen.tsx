import {
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import React, { useContext, useEffect, useState } from "react";
import {
  AppButton,
  AppSafeArea,
  AppText,
  AppView,
  AuthHeader,
  CommonHeader,
} from "../../../res/components/commonComponents";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { t } from "i18next";
import PricePlan from "../../../res/components/PlanComponent/PricePlanComponent";
import { Logger } from "../../../res/Helper";
import NetworkManager from "../../../res/Network/NetworkManager";
import { SUBSCRIPTION_LIST } from "../../../res/Network/URL";
import useStore from "../../zustand/store";
import BackIcon from "../../../res/assets/svg/circleback.svg";
import { initStripe, useStripe } from "@stripe/stripe-react-native";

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
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  useEffect(() => {
    initStripe({
      publishableKey: "publishableKey",
      urlScheme: "com.hiastro/stripe-redirect",
    });
  }, []);

  const [loading, setLoading] = useState(false);

  const fetchPaymentSheetParams = async () => {
    const response = await fetch(`${"API_URL"}/payment-sheet`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });
    const { paymentIntent, ephemeralKey, customer } = await response.json();

    return {
      paymentIntent,
      ephemeralKey,
      customer,
    };
  };

  const _getSubscriptionList = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        `${SUBSCRIPTION_LIST}?page=1&perPage=10`,
        undefined,
        false
      );
      Logger.log("response", response);
      if (response != undefined) {
        setSubscriptionList(response?.data?.list);
      } else {
        clearSubscriptionList();
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  useEffect(() => {
    _getSubscriptionList();
    initializePaymentSheet();
  }, []);
  const initializePaymentSheet = async () => {
    const { paymentIntent, ephemeralKey, customer } =
      await fetchPaymentSheetParams();

    const { error } = await initPaymentSheet({
      merchantDisplayName: "Example, Inc.",
      customerId: customer,
      customerEphemeralKeySecret: ephemeralKey,
      paymentIntentClientSecret: paymentIntent,
      // Set `allowsDelayedPaymentMethods` to true if your business can handle payment
      //methods that complete payment after a delay, like SEPA Debit and Sofort.
      allowsDelayedPaymentMethods: true,
      defaultBillingDetails: {
        name: "Jane Doe",
      },
    });
    if (!error) {
      setLoading(true);
    }
  };
  const openPaymentSheet = async () => {
    const { error } = await presentPaymentSheet();

    if (error) {
      Alert.alert(`Error code: ${error.code}`, error.message);
    } else {
      Alert.alert("Success", "Your order is confirmed!");
    }
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <CommonHeader
        title={"Pick Your Plan"}
        isRightButtonVisible={false}
      ></CommonHeader>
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
        data={subscriptionList}
        keyExtractor={(item) => item.title}
        renderItem={({ item }) => <PricePlan key={item.title} {...item} />}
      />
      <AppButton
        text="Check Out"
        onPress={() => {
          openPaymentSheet();
        }}
      />
    </AppSafeArea>
  );
};

export default PlanScreen;

const styles = StyleSheet.create({});
