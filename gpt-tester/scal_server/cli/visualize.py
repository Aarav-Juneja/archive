import matplotlib.pyplot as plt
import sys

def main():
    # Step 1: Read command-line arguments
    if len(sys.argv) < 2:
        print("Usage: python visualize.py <file1> <file2> ...")
        return

    answer_files = sys.argv[1:]

    # Step 2: Read answers from each file and calculate correct counts
    n= 1008
    correct_counts = []
    inc_counts = []
    e_counts = []
    labels = []

    for answer_file in answer_files:
        with open(answer_file, 'r') as file:
            answers = file.read().splitlines()
            inc_count = sum(1 for a in answers[:n] if a == '0')
            correct_count = sum(1 for a in answers[:n] if a == '1')
            e_count = sum(1 for a in answers[:n] if a == '2' or a == '3')
            inc_counts.append(inc_count)
            e_counts.append(e_count)
            print(f"File: {answer_file}, Correct Count: {correct_count}, Incorrect Count: {inc_count}, Error Count: {e_count}")
            correct_counts.append(correct_count)
            labels.append(answer_file)
    labels = ["ChatGPT", "Claude", "Gemini"]
    # Step 3: Plot the data
    plt.bar(labels, correct_counts, color='blue')
    plt.bar(labels, inc_counts, color='orange', bottom=correct_counts)
    plt.bar(labels, e_counts, color='red', bottom=[i+j for i,j in zip(correct_counts, inc_counts)])
    plt.xlabel('AI Models', fontsize=10)
    plt.ylabel('Number of Correct Answers')
    plt.title('Number of Correct Answers per AI Model', fontsize=16)
    # plt.xticks(rotation=45, ha='right')
    plt.legend(['Correct', 'Incorrect', 'Errors'])
    plt.tight_layout()
    plt.show()

if __name__ == "__main__":
    main()