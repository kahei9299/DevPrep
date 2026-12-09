## Approach

Use a fixed-size ring buffer with head index and count. Enqueue writes at `(head + count) % k`, dequeue advances head. Front/Rear read the boundary elements. Booleans are encoded as 1/0 integers.

## Complexity Analysis

- **Time Complexity:** O(1) per operation.
- **Space Complexity:** O(k) for the buffer.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> runCircularQueue(vector<string>& operations, vector<int>& values) {
        int k = values[0];
        vector<int> buf(k);
        int head = 0, count = 0;
        vector<int> answers;
        for (int i = 1; i < (int)operations.size(); i++) {
            auto& op = operations[i];
            if (op == "enQueue") {
                if (count == k) {
                    answers.push_back(0);
                } else {
                    buf[(head + count) % k] = values[i];
                    count++;
                    answers.push_back(1);
                }
            } else if (op == "deQueue") {
                if (count == 0) {
                    answers.push_back(0);
                } else {
                    head = (head + 1) % k;
                    count--;
                    answers.push_back(1);
                }
            } else if (op == "Front") {
                answers.push_back(count == 0 ? -1 : buf[head]);
            } else if (op == "Rear") {
                answers.push_back(count == 0 ? -1 : buf[(head + count - 1) % k]);
            } else if (op == "isEmpty") {
                answers.push_back(count == 0 ? 1 : 0);
            } else { // isFull
                answers.push_back(count == k ? 1 : 0);
            }
        }
        return answers;
    }
};
```

## Important Edge Cases

- Enqueue when full — returns 0.
- Dequeue when empty — returns 0.
- Front/Rear on empty queue — returns -1.
