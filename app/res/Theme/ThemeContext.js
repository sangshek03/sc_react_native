import React, { Component } from "react";

export const ThemeContext = React.createContext();

export default class ThemeContextProvider extends Component {
  constructor(props) {
    super(props);
    this.state = {
      currentTheme: "light",
      theme: themes.light,
    };
  }

  toggleTheme = async (theme) => {
    if (this.state.currentTheme != theme)
      this.setState({
        currentTheme: theme,
        theme: theme == "light" || theme == null ? themes.light : themes.dark,
      });
  };

  componentDidMount = async () => {};

  render() {
    return (
      <ThemeContext.Provider
        value={{
          ...this.state.theme,
          toggleTheme: this.toggleTheme,
          currentTheme: this.state.currentTheme,
        }}
      >
        {this.props.children}
      </ThemeContext.Provider>
    );
  }
}

export const themes = {
  light: {
    white: "#FFFF",
    black: "#000000",
    themeColor: "#6C4AB6",
    primaryBlack: "#190C2F",
    color9B: "#81759B",
    colorE0: "#CCC3E0",
    color8C: "#5A3E8C",
    colorFB: "#F5F2FB",
    color89: "#746789",
    color6D: "#55496D",
    colorC5: "#C0C4C5",
  },
  dark: {
    white: "#FFFF",
    black: "#000000",
    themeColor: "#6C4AB6",
    primaryBlack: "#190C2F",
    color9B: "#81759B",
    colorE0: "#CCC3E0",
    color8C: "#5A3E8C",
    colorFB: "#F5F2FB",
    color89: "#746789",
    color6D: "#55496D",
    colorC5: "#C0C4C5",
  },
};
