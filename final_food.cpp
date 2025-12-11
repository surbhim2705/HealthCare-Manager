#include <iostream>
#include <vector>
#include <string>
#include <iomanip>
#include <algorithm>
using namespace std;

struct FoodItem {
    string name;
    int calories;
};

float calculateBMR(int age, float weight, float height, char gender) {
    if (gender == 'M' || gender == 'm') {
        return 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        return 10 * weight + 6.25 * height - 5 * age - 161;
    }
}

void displayFoodTable(const vector<FoodItem>& foodList) {
    cout << "\nAvailable Food Items:\n";
    cout << left << setw(25) << "Food" << "Calories\n";
    cout << string(35, '-') << "\n";
    for (const auto& item :foodList) {
        cout << left << setw(25) << item.name << item.calories << "\n";
    }
    cout << string(35, '-') << "\n";
}

void displaySchedule(const vector<pair<string, FoodItem>>& schedule) {
    cout << "\nSystem-Generated Daily Meal Plan:\n";
    cout << left << setw(10) << "Time" << setw(20) << "Food" << "Calories\n";
    cout << string(45, '-') << "\n";
    for (const auto& entry : schedule) {
        cout << left << setw(10) << entry.first << setw(20) << entry.second.name << entry.second.calories << "\n";
    }
    cout << string(45, '-') << "\n";
}

void displayUserSchedule(const vector<pair<string, vector<FoodItem>>>& userSchedule) {
    cout << "\nYour Entered Meal Plan:\n";
    for (const auto& entry : userSchedule) {
        cout << entry.first << ": ";
        if (entry.second.empty()) {
            cout << "Null (No Meal Entered)\n";
        } else {
            for (const auto& item : entry.second) {
                cout << item.name << " (" << item.calories << " cal) ";
            }
            cout << "\n";
        }
    }
}

string toLowerCase(const string& str) {
    string lower = str;
    transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
    return lower;
}

bool handleThreeNulls(int& nullCount, const vector<FoodItem>& foodList) {
    nullCount++;
    if (nullCount == 3) {
        cout << "\n⚠️  You've skipped 3 meals! Here are some suggested foods to recover calories:\n";
        for (int i = 0; i < 5 && i < foodList.size(); ++i) {
            cout << "- " << foodList[i].name << " (" << foodList[i].calories << " cal)\n";
        }
        cout << "Try to eat something from the above to maintain your energy.\n";
        nullCount = 0;
        return true;
    }
    return false;
}

int getValidIntInput(const string& prompt, int minVal, int maxVal) {
    int value;
    while (true) {
        cout << prompt;
        cin >> value;
        if (cin.fail() || value < minVal || value > maxVal) {
            cin.clear();
            cin.ignore(10000, '\n');
            cout << "Invalid input. Please enter a value between " << minVal << " and " << maxVal << ".\n";
        } else {
            break;
        }
    }
    return value;
}

float getValidFloatInput(const string& prompt, float minVal, float maxVal) {
    float value;
    while (true) {
        cout << prompt;
        cin >> value;
        if (cin.fail() || value < minVal || value > maxVal) {
            cin.clear();
            cin.ignore(10000, '\n');
            cout << "Invalid input. Please enter a value between " << minVal << " and " << maxVal << ".\n";
        } else {
            break;
        }
    }
    return value;
}

char getValidGenderInput() {
    char gender;
    while (true) {
        cout << "Enter your gender (M/F): ";
        cin >> gender;
        gender = toupper(gender);
        if (gender == 'M' || gender == 'F') {
            break;
        } else {
            cout << "Invalid input. Please enter 'M' or 'F'.\n";
        }
    }
    return gender;
}

void checkConsecutiveNulls(const vector<pair<string, vector<FoodItem>>>& userSchedule, const vector<FoodItem>& foodList) {
    int nullCount = 0;
    for (const auto& entry : userSchedule) {
        if (entry.second.empty()) {
            nullCount++;
            if (nullCount == 3) {
                cout << "\n  Alert: You skipped 3 consecutive meals. Suggested foods:\n";
                for (int i = 0; i < 5 && i < foodList.size(); ++i) {
                    cout << "- " << foodList[i].name << " (" << foodList[i].calories << " cal)\n";
                }
                nullCount = 0;
            }
        } else {
            nullCount = 0;
        }
    }
}

int main() {
    int age = getValidIntInput("Enter your age: ", 10, 100);
    float weight = getValidFloatInput("Enter your weight in kg: ", 20, 150);
    float height = getValidFloatInput("Enter your height in cm: ", 50, 250);
    char gender = getValidGenderInput();

    float bmr = calculateBMR(age, weight, height, gender);
    cout << "\nYour required daily calories (BMR) is: " << bmr << " calories\n";

    vector<FoodItem> foodList = {
        {"Milk", 150}, {"Fruits", 120}, {"Tea", 30}, {"Lunch", 600}, {"Eggs", 155}, {"Bread", 80}, {"Rice", 200},
        {"Chicken", 250}, {"Fish", 180}, {"Vegetables", 90}, {"Soup", 150}, {"Pasta", 350}, {"Salad", 110},
        {"Yogurt", 100}, {"Nuts", 170}, {"Juice", 130}, {"Oatmeal", 200}, {"Cheese", 120}, {"Muffin", 290},
        {"Cereal", 220}, {"Smoothie", 180}, {"Pizza", 300}, {"Burger", 450}, {"Ice Cream", 250}, {"Chocolate", 210},
        {"Coffee", 50}, {"Sandwich", 320}, {"Steak", 400}, {"Potatoes", 150}, {"Tacos", 350}, {"Chapati", 180},
        {"Dosa", 200}, {"Vada Pav", 250}, {"Idli Sambar", 220}, {"Upma", 190}, {"Uttappa", 230}, {"Kurkure", 210},
        {"Samosa", 180}, {"Shira", 200}, {"Pohe", 190}, {"Pani Puri", 220}, {"Dabeli", 230}, {"Bhel", 200},
        {"Chat", 190}, {"Ragada", 210}, {"Maggie", 220}, {"Biscuits", 180}, {"Lassi", 180}, {"Pepsi", 150},
        {"Coldrinks", 160}, {"Frooti", 170}, {"Toast", 120}, {"Khari", 140}, {"Dry Fruits", 250},
        {"Gulab Jamun", 300}, {"Barfi", 280}, {"Vrn-Bhat", 350}, {"Shrikhand", 320}, {"Basundi", 340}
    };

    vector<pair<string, FoodItem>> schedule = {
        {"8 AM", foodList[2]}, {"8:30 AM", foodList[34]}, {"9 AM", foodList[4]},
        {"10 AM", foodList[38]}, {"11 AM", foodList[36]}, {"12 PM", foodList[3]},
        {"1 PM", foodList[30]}, {"2 PM", foodList[42]}, {"3 PM", foodList[15]},
        {"4 PM", foodList[0]}, {"5 PM", foodList[7]}, {"6 PM", foodList[12]},
        {"7 PM", foodList[27]}, {"8 PM", foodList[32]}
    };

    displaySchedule(schedule);
    displayFoodTable(foodList);

    vector<pair<string, vector<FoodItem>>> userSchedule;
    string time, foodName;
    int totalCalories = 0;
    float remainingCalories = bmr;
    int nullCount = 0;

    vector<string> fixedTimes = {
        "8 AM", "9 AM", "10 AM", "11 AM", "12 PM",
        "1 PM", "2 PM", "3 PM", "4 PM", "5 PM", "6 PM", "7 PM", "8 PM"
    };

    cout << "\nEnter your meals for the day as prompted (from 8 AM to 8 PM).\n";
    cin.ignore();

    for (int i = 0; i < fixedTimes.size(); ++i) {
        string expectedTime = fixedTimes[i];
        cout << "\nEnter meal time (expected: " << expectedTime << "): ";
        getline(cin, time);

        if (toLowerCase(time) != toLowerCase(expectedTime)) {
            cout << "  Please enter the previous time entry first: " << expectedTime << "\n";
            --i;
            continue;
        }

        vector<FoodItem> mealItems;
        int mealCalories = 0;

        cout << "Enter food names you ate (type 'done' when finished, or 'Null' to skip this time):\n";

        while (true) {
            cout << "> ";
            getline(cin, foodName);
            string foodLower = toLowerCase(foodName);

            if (foodLower == "done") {
                if (!mealItems.empty()) {
                    totalCalories += mealCalories;
                    remainingCalories -= mealCalories;
                    cout << "\n Total calories gained for " << time << ": " << mealCalories << " cal\n";
                    cout << " Remaining calories to reach your goal: " << remainingCalories << " cal\n";
                }
                break;
            }

            if (foodLower == "null") {
                userSchedule.push_back({time, {}});
                if (handleThreeNulls(nullCount, foodList)) {
                    cout << "\nNow please enter your next meal.\n";
                }
                break;
            }

            bool found = false;
            for (const auto& item : foodList) {
                if (toLowerCase(item.name) == foodLower) {
                    mealItems.push_back(item);
                    mealCalories += item.calories;
                    nullCount = 0;
                    found = true;
                    break;
                }
            }

            if (!found) {
                cout << "Invalid food item. Please enter a valid food from the list.\n";
            }
        }

        if (!mealItems.empty()) {
            userSchedule.push_back({time, mealItems});
        }
    }

    displayUserSchedule(userSchedule);
    checkConsecutiveNulls(userSchedule, foodList);
 cout << "\n================ Final Calorie Summary ================\n";
    cout << " Total Calories Consumed: " << totalCalories << " cal\n";
    if (remainingCalories >= 0)
        cout << "Remaining Calories: " << remainingCalories << " cal\n";
    else
        cout << "Exceeded Calorie Limit by: " << -remainingCalories << " cal\n";
    cout << "=======================================================\n";
    return 0;
}
