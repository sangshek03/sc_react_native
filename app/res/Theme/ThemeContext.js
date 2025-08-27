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
    colorFF: "#E9DFFF",
    colorF3: "#E9E4F3",
    color8A: "#5ECC8A",
    colorBFF: "#FCFBFF",
    colorF1: "#E8E6F1",
    colorF9: "#F5F2F9",
    colorF5:'#8A58F5',
    colorFF3:'#E5DFF3',
    color2C: '#32A02C'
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
    colorFF: "#E9DFFF",
    colorF3: "#E9E4F3",
    color8A: "#5ECC8A",
    colorBFF: "#FCFBFF",
    colorF1: "#E8E6F1",
    colorF9: "#F5F2F9",
    colorF5: "#8A58F5",
    colorFF3:'#E5DFF3',
    color2C: '#32A02C'
  },
};
