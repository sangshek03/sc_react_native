import {View, Text, TouchableOpacity, Alert, FlatList} from 'react-native';
import React, {useState} from 'react';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  AppButton,
  AppChip,
  AppDivider,
  AppEmptyState,
  AppHeader,
  AppInput,
  AppListItem,
  AppPopUp,
  Card,
  ImagePickerBottomSheet,
  PhoneInput,
} from '../../res/components/commonComponents';
import {useForm} from 'react-hook-form';
import {nameRegex} from '../utils/constant';
import {useTranslation} from 'react-i18next';
import Utility from '../utils/Utility';

const Componentlist = ({navigation}) => {
  const {t} = useTranslation();
  const {control} = useForm();
  const [visible, setVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [id, setId] = useState(-1);
  const [list, setlist] = useState([
    {
      id: 1,
      text: t('componentlist'),
    },
    {
      id: 2,
      text: 'Input Component',
    },
    {
      id: 3,
      text: 'Button Component',
    },
    {
      id: 4,
      text: 'PopUp Component',
    },
    {
      id: 5,
      text: 'ImagePicker Component',
    },
    {id: 6, text: 'CountryCodePhoneInput Component'},
    {id: 7, text: 'Card Component'},
    {id: 8, text: 'Header Component'},
    {id: 9, text: 'Divider Component'},
    {id: 10, text: 'Chip Component'},
    {id: 11, text: 'ListItem Component'},
    {id: 12, text: 'EmptyState Component'},
  ]);

  const _renderItem = ({item, index}) => {
    return (
      <View style={{alignItems: 'center'}}>
        <TouchableOpacity
          onPress={() => {
            item.id == 4 && setVisible(true);
            item.id == 5 && setPickerVisible(true);
            id != -1 ? setId(-1) : setId(item.id);
          }}
          style={{
            padding: 10,
          }}>
          <Text>{item.text}</Text>
        </TouchableOpacity>
        <AppDivider />
      </View>
    );
  };
  return (
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}}>
      {id == 8 && <AppHeader title={'Header'} onBackPress={() => {}} />}

      <View
        style={{
          flex: 1,
          backgroundColor: 'white',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <FlatList
          showsVerticalScrollIndicator={false}
          data={list}
          renderItem={_renderItem}
          contentContainerStyle={{
            alignItems: 'center',
            justifyContent: 'center',
          }}
        />
        {id == 2 && (
          <AppInput
            label={'Name'}
            control={control}
            name={'name'}
            rules={{
              required: 'Name is required',
              pattern: {
                value: nameRegex,
                message: 'Enter valid name',
              },
            }}
            placeholder={'Enter Name'}
          />
        )}
        {id == 3 && <AppButton />}
        {id == 4 && (
          <AppPopUp
            visible={visible}
            onConfirm={() => {}}
            onClose={() => setVisible(false)}
          />
        )}
        {id == 5 && (
          <ImagePickerBottomSheet
            visible={pickerVisible}
            onClose={() => setPickerVisible(false)}
            onImagePicked={() => {}}
          />
        )}
        {id == 6 && <PhoneInput onChange={fullNumber => {}} />}
        {id == 7 && (
          <Card>
            <Text style={{fontSize: 18, fontWeight: 'bold'}}>Hello</Text>
            <Text>This is a reusable Card component in React Native.</Text>
          </Card>
        )}
        {id === 9 && <AppDivider />}
        {id === 10 && <AppChip label={'Chip example'} />}
        {id === 11 && (
          <AppListItem
            icon={<Text>{'Icon'}</Text>}
            title={'Title'}
            subtitle={'Subtitle'}
          />
        )}
        {id === 12 && <AppEmptyState icon={<Text>{'Icon'}</Text>} />}
        <TouchableOpacity onPress={() => navigation.navigate('bottomTab')}>
          <Text>{'Go to dashboard'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Componentlist;
