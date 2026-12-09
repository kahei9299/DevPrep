## Approach

Iterate through both strings simultaneously, appending one character from each in alternating fashion. Append any remaining characters from the longer string.

## Complexity Analysis

- **Time Complexity:** O(n + m)
- **Space Complexity:** O(n + m) for the result

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string mergeAlternately(string word1, string word2) {
        string result;
        int i = 0, j = 0;
        while (i < (int)word1.size() && j < (int)word2.size()) {
            result += word1[i++];
            result += word2[j++];
        }
        while (i < (int)word1.size()) result += word1[i++];
        while (j < (int)word2.size()) result += word2[j++];
        return result;
    }
};
```

## Important Edge Cases

- One string much longer than the other
- One string empty: returns the other
- Equal length strings: perfectly interleaved
