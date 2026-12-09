## Approach

Track each value's frequency in a hash map and maintain one stack per frequency level. `maxFreq` records the highest active frequency. Push increments the value's frequency and pushes onto the corresponding group. Pop removes from the `maxFreq` group, decrements the value's frequency, and lowers `maxFreq` when the group empties.

## Complexity Analysis

- **Time Complexity:** O(1) per push/pop operation.
- **Space Complexity:** O(m) for m total operations.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> runFreqStack(vector<string>& operations, vector<int>& values) {
        unordered_map<int, int> freq;
        unordered_map<int, vector<int>> groups;
        int maxFreq = 0;
        vector<int> answers;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "push") {
                int v = values[i];
                int f = ++freq[v];
                if (f > maxFreq) maxFreq = f;
                groups[f].push_back(v);
            } else {
                int v = groups[maxFreq].back();
                groups[maxFreq].pop_back();
                freq[v]--;
                if (groups[maxFreq].empty()) maxFreq--;
                answers.push_back(v);
            }
        }
        return answers;
    }
};
```

## Important Edge Cases

- Popping when multiple values share the max frequency — most recently pushed wins.
- Pushing the same value many times increases its frequency each time.
- Single push then pop.
