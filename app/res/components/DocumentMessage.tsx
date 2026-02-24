import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Image,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  InteractionManager,
} from "react-native";
import PdfPageImage from "react-native-pdf-page-image";
import RNFS from "react-native-fs";
import Document from "../assets/svg/document.svg";
import { AppText, AppView } from "./commonComponents";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { useContext } from "react";
import {
  downloadDocs,
  getDocumentMeta,
  getMimeType,
  Logger,
  phoneWidth,
} from "../Helper";
import { viewDocument } from "@react-native-documents/viewer";
import Utility from "../../src/utils/Utility";
type Props = {
  uri: string; // file path (file://...) OR remote URL (https://...)
  name?: string;
  onLongPress?: () => void;
  disabled?: boolean;
};

const DocumentPreview: React.FC<Props> = ({
  uri,
  name,
  onLongPress,
  disabled,
}) => {
  const theme = useContext(ThemeContext);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const isPdf = name?.toLowerCase().endsWith(".pdf");
  const extension = name?.split(".").pop();
  const [pageCount, setPageCount] = useState(0);
  const [size, setSize] = useState("");
  const [isLoading, setIsLoading] = useState(false); // Start as false to show UI immediately
  const [metadataLoaded, setMetadataLoaded] = useState(false);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Only load thumbnail, skip metadata loading initially
  useEffect(() => {
    // Create new AbortController for this effect
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    // Use InteractionManager to defer thumbnail generation
    const handle = InteractionManager.runAfterInteractions(async () => {
      // Check if component is still mounted before starting
      if (!isMountedRef.current || signal.aborted) return;

      // Only generate PDF thumbnail (lighter operation)
      if (isPdf) {
        try {
          const result = await PdfPageImage.generate(uri, 0);
          // Only update state if component is still mounted and not aborted
          if (isMountedRef.current && !signal.aborted) {
            setThumbnail(result.uri);
          }
        } catch (err) {
          if (!signal.aborted) {
            console.error("PDF thumbnail error:", err);
          }
        }
      }
    });

    // Cleanup function
    return () => {
      handle.cancel();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [uri]);

  // Auto-load metadata after a delay (only for PDFs)
  useEffect(() => {
    if (!isPdf || metadataLoaded || isLoading) return;

    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        loadMetadata();
      }
    }, 2000); // Load after 2 seconds

    return () => clearTimeout(timer);
  }, [isPdf, metadataLoaded, isLoading]);

  // Separate effect for metadata loading - only when needed
  const loadMetadata = () => {
    if (metadataLoaded || isLoading) return;

    setIsLoading(true);
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    InteractionManager.runAfterInteractions(async () => {
      if (!isMountedRef.current || signal.aborted) return;

      try {
        const documentMeta = await getDocumentMeta(uri);
        Logger.log("documentMeta", documentMeta);

        // Only update state if component is still mounted and not aborted
        if (isMountedRef.current && !signal.aborted) {
          setPageCount(documentMeta.pageCount);
          setSize(documentMeta.size);
          setIsLoading(false);
          setMetadataLoaded(true);
        }
      } catch (err) {
        if (!signal.aborted) {
          console.error("Document processing error:", err);
          if (isMountedRef.current) {
            setIsLoading(false);
          }
        }
      }
    });
  };

  // Cleanup function to prevent state updates on unmounted components
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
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
        "You don't have an app installed to open this file type.",
      );
    });
  };

  return (
    <TouchableOpacity
      disabled={disabled}
      style={{}}
      onLongPress={onLongPress}
      onPress={() => {
        // Load metadata if not already loaded
        if (!metadataLoaded && !isLoading) {
          loadMetadata();
        }
        viewDoc(uri);
      }}
    >
      {isPdf && thumbnail ? (
        <Image source={{ uri: thumbnail }} style={styles.preview} />
      ) : (
        <View style={styles.iconContainer}>
          <Document />
        </View>
      )}

      {name ? (
        <AppView
          style={{
            width: "100%",
            backgroundColor: "#F8F4FF",
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderBottomLeftRadius: 10,
            borderBottomRightRadius: 10,
          }}
        >
          <AppText
            numberOfLines={1}
            style={{
              ...apptheme.h13_500,
              color: theme.primaryBlack,
              paddingBottom: 6,
            }}
          >
            {name}
          </AppText>
          <AppView
            isRow
            style={{
              width: "60%",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
                width: isLoading ? "50%" : null,
              }}
            >
              {extension === "pdf"
                ? isLoading
                  ? "Loading"
                  : metadataLoaded
                  ? `${pageCount} page`
                  : "PDF"
                : ""}
            </AppText>
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
              }}
            >
              {extension === "pdf"
                ? isLoading
                  ? ""
                  : metadataLoaded
                  ? ` ${size} mb`
                  : ""
                : ""}
            </AppText>
            <AppText
              style={{
                ...apptheme.h11_400,
                color: theme.color89,
              }}
            >
              {extension === "pdf" ? " PDF" : ""}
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
    width: "100%",
    height: 80,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  iconContainer: {
    width: "100%",
    height: 80,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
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
