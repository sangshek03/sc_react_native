import React, { useContext } from "react";
import { AppText, AppView } from "../commonComponents";
import { t } from "i18next";
import { apptheme } from "../../Theme/theme";
import PricePlanTick from "../../../res/assets/svg/PricePlanTick.svg";
import RecommandedPlan from "../../../res/assets/svg/RecommonedPlan.svg";
import { ThemeContext } from "../../Theme/ThemeContext";
import { useTranslation } from "react-i18next";

const plantems = [
  "Unlimited messages",
  "Priority support",
  "Customizable themes",
  "Advance analytics",
  "Exclusive content",
];

const PricePlan: React.FC = (props: any) => {
  const { title, price, timePeriod, data, subscription_details } = props;
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  return (
    <AppView>
      <AppView
        style={{
          margin: 16,
          backgroundColor: theme.white,
          borderRadius: 16,
          borderColor: title === "Half-Yearly" ? theme.colorF5 : theme.colorFF3,
          borderWidth: title === "Half-Yearly" ? 2 : 1,
          shadowColor: theme.black,
          shadowRadius: 16,
          shadowOpacity: 0.1,
          shadowOffset: { height: 10, width: 10 },
          elevation: 16,
        }}
      >
        <AppView style={{ padding: 22 }}>
          {title === "Half-Yearly" ? (
            <AppView
              isRow
              style={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <AppText
                style={{
                  ...apptheme.h16_400,
                  paddingTop: 10,
                  color: theme.color8C,
                }}
              >
                {t(title)}
              </AppText>
              <RecommandedPlan style={{ height: 24, width: 24 }} />
            </AppView>
          ) : (
            <AppView isRow style={{ alignItems: "center" }}>
              <AppText
                style={{
                  ...apptheme.h16_400,
                  paddingTop: 10,
                  color: theme.color8C,
                }}
              >
                {subscription_details?.title}
              </AppText>
              <AppText
                style={{
                  paddingTop: 10,
                }}
              >
                {`(${subscription_details?.subscriptionType})`}
              </AppText>
            </AppView>
          )}

          <AppView isRow style={{ alignItems: "center" }}>
            <AppText
              style={{
                ...apptheme.h16_400,
                color: theme.primaryBlack,
              }}
            >
              {t("₹")}
            </AppText>
            <AppText
              style={{
                ...apptheme.h26_700,
                color: theme.primaryBlack,
              }}
            >
              {` ${subscription_details?.amount}`}
            </AppText>
            <AppText
              style={{
                ...apptheme.h16_400,
                color: theme.primaryBlack,
              }}
            >
              {subscription_details?.subscriptionType == "trial"
                ? ""
                : subscription_details?.subscriptionType}
            </AppText>
          </AppView>
          {subscription_details?.features?.map(
            (item: any | string | string[]) => (
              <AppView
                isRow
                style={{
                  alignItems: "center",
                  paddingTop: 8,
                  paddingBottom: 8,
                }}
              >
                <PricePlanTick style={{ height: 14, width: 14 }} />
                <AppText
                  style={{
                    ...apptheme.h14,
                    color: theme.color89,
                    marginLeft: 12,
                  }}
                >
                  {t(item)}
                </AppText>
              </AppView>
            )
          )}
        </AppView>
      </AppView>
      {title === "Half-Yearly" ? (
        <AppView
          style={{
            marginLeft: 50,
            marginTop: 4,
            height: 26,
            width: 131,
            backgroundColor: theme.color2C,
            alignItems: "center",
            justifyContent: "center",
            position: "absolute",
            borderRadius: 6,
          }}
        >
          <AppText
            style={{
              ...apptheme.h15,
              color: theme.white,
            }}
          >
            {t("Recommonded")}
          </AppText>
        </AppView>
      ) : null}
    </AppView>
  );
};
export default PricePlan;
