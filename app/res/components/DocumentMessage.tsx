import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Image,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import PdfPageImage from "react-native-pdf-page-image";
import RNFS from "react-native-fs";
import Document from "../assets/svg/document.svg";
import { AppText, AppView } from "./commonComponents";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { useContext } from "react";
import { downloadDocs, getDocumentMeta, getMimeType, Logger } from "../Helper";
import { viewDocument } from "@react-native-documents/viewer";
import Utility from "../../src/utils/Utility";
type Props = {
  uri: string; // file path (file://...) OR remote URL (https://...)
  name?: string;
  onLongPress?: () => void;
};

const DocumentPreview: React.FC<Props> = ({ uri, name, onLongPress }) => {
  const theme = useContext(ThemeContext);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const isPdf = name?.toLowerCase().endsWith(".pdf");
  const extension = name?.split(".").pop();
  const [pageCount, setPageCount] = useState(0);
  const [size, setSize] = useState("");
  const isMountedRef = useRef(true);

  useEffect(() => {
    const generateThumbnail = async () => {
      if (isPdf) {
        try {
          const result = await PdfPageImage.generate(uri, 0);
          // Only update state if component is still mounted
          if (isMountedRef.current) {
            setThumbnail(result.uri);
            Logger.log("result", result);
          }
        } catch (err) {
          console.error("PDF thumbnail error:", err);
        }
      }
      const documentMeta = await getDocumentMeta(uri);
      Logger.log("documentMeta", documentMeta);
      // Only update state if component is still mounted
      if (isMountedRef.current) {
        setPageCount(documentMeta.pageCount);
        setSize(documentMeta.size);
      }
    };
    generateThumbnail();
  }, [uri]);

  // Cleanup function to prevent state updates on unmounted components
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const viewDoc = async (uri: string) => {
    Logger.log("uri", uri);
    // const localPath = await downloadDocs(uri, name || "");
    const mimeType = getMimeType(name || "");
    viewDocument({
      uri: `${uri}`,
      mimeType: mimeType,
    }).catch((error) => {
      Logger.log("errr", error);
      Alert.alert(
        "No App Found",
        "You don't have an app installed to open this file type."
      );
    });
  };

  return (
    <TouchableOpacity onLongPress={onLongPress} onPress={() => viewDoc(uri)}>
      {isPdf && thumbnail ? (
        <Image source={{ uri: thumbnail }} style={styles.preview} />
      ) : (
        <View style={styles.iconContainer}>
          <Document />
        </View>
      )}

      {name ? (
        <AppView style={{ backgroundColor: "#F8F4FF" }}>
          <AppText
            numberOfLines={1}
            style={{
              ...apptheme.h13_500,
              color: theme.primaryBlack,
              padding: 10,
            }}
          >
            {name}
          </AppText>
          <AppView
            isRow
            style={{
              bottom: 5,
              alignItems: "center",
              justifyContent: "space-around",
            }}
          >
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
              }}
            >
              {extension === "pdf" ? `${pageCount} page` : ""}
            </AppText>
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
              }}
            >
              {extension === "pdf" ? `${size} mb` : ""}
            </AppText>
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
              }}
            >
              {extension === "pdf" ? "PDF" : ""}
            </AppText>
            <Document width={16} height={16} />
          </AppView>
        </AppView>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 120,
    alignItems: "center",
    margin: 8,
  },
  preview: {
    width: 174,
    height: 80,
  },
  iconContainer: {
    //width: 120,
    height: 74,
    borderRadius: 6,
    backgroundColor: "#f5f5f5",
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    marginTop: 6,
    fontSize: 12,
    color: "#333",
  },
});

export default DocumentPreview;
